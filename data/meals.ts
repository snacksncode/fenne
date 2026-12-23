import {
  keepPreviousData,
  queryOptions,
  useMutation,
  useMutationState,
  useQueries,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';
import { atom, getDefaultStore, useAtomValue } from 'jotai';
import { useEffect, useRef, useState } from 'react';
import { sortBy } from 'remeda';
import { keys, refresh } from '@/data/keys';
import type { MealCategory } from '@/data/recipes';
import { getMonthRange, shiftMonth } from '@/date-tools';
import { api } from '@/lib/api';
import { createOnce } from '@/lib/create-once';

export type MealDTO = {
  id: number;
  /** The name of the recipe, also of a deleted one, or the text of the meal. */
  name: string;
  date: string;
  category: MealCategory;
  recipe_id: number | null;
};

export type SuggestedRecipeDTO = { id: number; name: string };

/** In the order of a day. */
export const CATEGORIES: MealCategory[] = ['breakfast', 'lunch', 'dinner', 'snack', 'baking'];

const mealsQuery = (from: string, to: string) =>
  queryOptions({
    queryKey: keys.meals(from, to),
    queryFn: () => api.get<MealDTO[]>(`/meals?from=${from}&to=${to}`),
    staleTime: Infinity,
  });

/** Everything planned from today on. */
export const mealsAheadQuery = (today: string) => mealsQuery(today, shiftMonth(today, 3));

/** The whole month of `day`, so that the days of the Menu share a few requests. */
export const monthMealsQuery = (day: string) => {
  const { from, to } = getMonthRange(day);
  return mealsQuery(from, to);
};

/** Meals of the days from `from` to `to`, in order. Earlier days stay visible while a wider range loads. */
export const useMeals = (from: string, to: string) =>
  useQuery({ ...mealsQuery(from, to), placeholderData: keepPreviousData });

/**
 * A new meal is on the screen before the server gives it an id. Until then it has a negative one, which screens opened in
 * the meantime keep using, so it can always be turned into the real one.
 */
const realIdsAtom = atom<Record<number, number>>({});
const store = getDefaultStore();
const arriving = new Map<number, Promise<number>>();
let lastNewId = 0;

/** Waits for the server to save a new meal. When it does not, whatever was to be done with the meal fails too. */
const realId = async (id: number) => arriving.get(id) ?? id;

/** Adds the changes that the server has yet to confirm, and puts the meals in the order of a day. */
function usePlanned() {
  const changes = useMutationState({
    filters: { mutationKey: CHANGE, status: 'pending' },
    select: ({ state }) => state.context as Preview | undefined,
  });
  const realIds = useAtomValue(realIdsAtom, { store });
  const withRealIds = ({ meals, ...change }: Preview) => ({
    ...change,
    meals: meals.map((meal) => ({ ...meal, id: realIds[meal.id] ?? meal.id })),
  });
  return (saved: MealDTO[]) =>
    sortBy(
      changes.reduce((result, change) => (change ? applyPreview(result, withRealIds(change)) : result), saved),
      ({ category }) => CATEGORIES.indexOf(category)
    );
}

/** Meals of one day. */
export function useDayMeals(date: string) {
  const planned = usePlanned();
  return useQuery({ ...monthMealsQuery(date), select: (saved) => planned(saved).filter((meal) => meal.date === date) });
}

/** One meal, also when it was named before the server gave it an id. */
export function useMealOfDay(date: string, id: number) {
  const realIds = useAtomValue(realIdsAtom, { store });
  return useDayMeals(date).data?.find((meal) => meal.id === (realIds[id] ?? id));
}

/**
 * Meals of whole months, each named by any of its days. `loaded` has only the months that are already here, and `failed`
 * the ones that could not be fetched. Those stay there while they are tried again.
 */
export function useMonthsMeals(months: string[]) {
  const planned = usePlanned();
  const results = useQueries({ queries: months.map(monthMealsQuery) });
  // A query forgets its error as soon as it tries again.
  const [errors, setErrors] = useState<Record<string, Error>>({});
  const isNew = (month: string, index: number) => results[index].error && results[index].error !== errors[month];
  if (months.some(isNew)) {
    setErrors({ ...errors, ...Object.fromEntries(months.flatMap((month, index) => (isNew(month, index) ? [[month, results[index].error!]] : []))) });
  }
  const errorOf = (month: string, index: number) => {
    const { data, error, errorUpdateCount, fetchStatus } = results[index];
    if (data) return null;
    return error ?? (errorUpdateCount ? errors[month] : null) ?? (fetchStatus === 'paused' ? NO_CONNECTION : null);
  };
  const failed = months.filter((month, index) => errorOf(month, index));
  return {
    meals: planned(results.flatMap(({ data }) => data ?? [])),
    loaded: months.filter((_, index) => results[index].data),
    failed,
    error: months.map(errorOf).find((error) => error) ?? null,
    retry: () => Promise.all(results.filter(({ data }) => !data).map(({ refetch }) => refetch())),
  };
}

const NO_CONNECTION = new Error('No connection');

/** What a new meal of a day most likely is: the kind planned most often of those that the day does not have yet. */
export function useLikelyCategory(date: string, today: string) {
  const { data: ahead = [] } = useQuery(mealsAheadQuery(today));
  const { data: planned = [] } = useDayMeals(date);
  const byUse = sortBy(
    CATEGORIES,
    [(category) => ahead.filter((meal) => meal.category === category).length, 'desc'],
    // Before anything is planned, it is the main meal.
    [(category) => category === 'lunch', 'desc']
  );
  return byUse.find((category) => !planned.some((meal) => meal.category === category)) ?? byUse[0];
}

const LONGEST_WAIT_MS = 400;

/**
 * Up to three recipes worth planning, with the time of the day they are for. Null for a moment, until they are known:
 * the first ones that come later are left out, so that they never move a list which is already on the screen. After a
 * change of the day or time the previous ones stay until the new ones are here.
 */
export function useSuggestedRecipes(date: string, category: MealCategory) {
  const client = useQueryClient();
  const [suggested, setSuggested] = useState<{ category: MealCategory; recipes: SuggestedRecipeDTO[] } | null>(null);
  const isFirst = useRef(true);
  useEffect(() => {
    let isWaiting = true;
    const settle = (recipes: SuggestedRecipeDTO[]) => {
      if (!isWaiting) return;
      isWaiting = false;
      isFirst.current = false;
      setSuggested({ category, recipes });
    };
    const timer = isFirst.current ? setTimeout(() => settle([]), LONGEST_WAIT_MS) : undefined;
    client
      .fetchQuery({
        queryKey: keys.mealSuggestion(date, category),
        queryFn: () => api.get<SuggestedRecipeDTO[]>(`/meal_suggestion?date=${date}&category=${category}`),
      })
      .then(settle, () => settle([]));
    return () => {
      isWaiting = false;
      clearTimeout(timer);
    };
  }, [client, date, category]);
  return suggested;
}

const CHANGE = ['meal-change'];

/** Meals as they will be after a change, or the ones that it takes away. */
type Preview = { meals: MealDTO[]; isDeleted?: boolean };

const applyPreview = (saved: MealDTO[], { meals, isDeleted }: Preview) => [
  ...saved.filter(({ id }) => !meals.some((meal) => meal.id === id)),
  ...(isDeleted ? [] : meals),
];

/** The change ends only when fresh data is here, so its preview gives way to the same meals. */
const useMealChange = <Variables, Result>(
  send: (variables: Variables) => Promise<Result>,
  preview: (variables: Variables) => Preview
) => {
  const client = useQueryClient();
  return useMutation({
    mutationKey: CHANGE,
    mutationFn: send,
    onMutate: preview,
    onSuccess: () => refresh(client, 'meals'),
  });
};

/** A meal has either a recipe or a text. */
const contentOf = ({ recipe_id, name }: Pick<MealDTO, 'recipe_id' | 'name'>) => (recipe_id ? { recipe_id } : { title: name });

export type NewMeal = Omit<MealDTO, 'id'>;

export function useCreateMeal() {
  const { mutateAsync } = useMealChange(
    ({ id: newId, date, category, ...content }: MealDTO) => {
      const created = createOnce<MealDTO>('/meals', { date, category, ...contentOf(content) });
      const arrival = created.then(({ id }) => {
        // From now on the preview stands for the same meal as the answer, so the meal is never there twice.
        store.set(realIdsAtom, (ids) => ({ ...ids, [newId]: id }));
        return id;
      });
      // Its failure is told by the mutation, also when nobody waits for the id.
      arrival.catch(() => {});
      arriving.set(newId, arrival);
      return created;
    },
    (meal) => ({ meals: [meal] })
  );
  return { mutateAsync: (meal: NewMeal) => mutateAsync({ ...meal, id: --lastNewId }) };
}

type MealChanges = { date: string } | { category: MealCategory } | Pick<MealDTO, 'recipe_id' | 'name'>;

/** Moves a meal or changes what it is. To undo, send the previous values. */
export const useUpdateMeal = () =>
  useMealChange(
    async ({ meal, changes }: { meal: MealDTO; changes: MealChanges }) =>
      api.patch<MealDTO>(`/meals/${await realId(meal.id)}`, 'name' in changes ? contentOf(changes) : changes),
    ({ meal, changes }) => ({ meals: [{ ...meal, ...changes }] })
  );

export const useDeleteMeal = () =>
  useMealChange(async ({ id }: MealDTO) => api.delete(`/meals/${await realId(id)}`), (meal) => ({ meals: [meal], isDeleted: true }));

export const useRestoreMeal = () =>
  useMealChange(async ({ id }: MealDTO) => api.post<MealDTO>(`/meals/${await realId(id)}/restore`), (meal) => ({ meals: [meal] }));

type Pair = [MealDTO, MealDTO];

/** Two meals in each other's place. */
export const swapPlaces = ([one, other]: Pair): Pair => [
  { ...one, date: other.date, category: other.category },
  { ...other, date: one.date, category: one.category },
];

export const useSwapMeals = () =>
  useMealChange(
    async ([one, other]: Pair) =>
      api.post<Pair>('/meals/swap', { meal_ids: [await realId(one.id), await realId(other.id)] }),
    (pair) => ({ meals: swapPlaces(pair) })
  );
