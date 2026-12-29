import {
  keepPreviousData,
  queryOptions,
  useMutation,
  useMutationState,
  useQueries,
  useQuery,
  useQueryClient,
  type QueryClient,
} from '@tanstack/react-query';
import { atom, getDefaultStore, useAtomValue } from 'jotai';
import { useEffect, useState } from 'react';
import { isDeepEqual, sortBy, unique } from 'remeda';
import { keys, refresh } from '@/data/keys';
import type { MealCategory } from '@/data/recipes';
import { daysUntil, getMonthRange, shiftMonth } from '@/date-tools';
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
    // Without `signal`: a month that was only passed on the way still comes.
    queryFn: () => api.get<MealDTO[]>(`/meals?from=${from}&to=${to}`),
    staleTime: Infinity,
  });

/** Everything planned from today on. Nobody plans further than a year. */
export const mealsAheadQuery = (today: string) => mealsQuery(today, shiftMonth(today, 12));
export const useMealsAhead = (today: string) => useQuery(mealsAheadQuery(today));

/** The recipe of a meal ahead, e.g. the one that a notification is about. It may have been moved, changed or deleted since then. */
export function useFindRecipeOfMeal() {
  const client = useQueryClient();
  return async (id: unknown, today: string) => {
    const meals = await client.ensureQueryData(mealsAheadQuery(today)).catch(() => []);
    return meals.find((meal) => meal.id === id)?.recipe_id;
  };
}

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
type NewMealId = { first: number; real?: number; arrival: Promise<number> };
const newIdsAtom = atom<NewMealId[]>([]);
const store = getDefaultStore();
let lastNewId = 0;
const newId = () => --lastNewId;

const realIdIn = (newIds: NewMealId[], id: number) => newIds.find(({ first }) => first === id)?.real ?? id;

/** The same for a meal before and after the server gives it an id, so that nothing on the screen starts again. */
export const mealKey = (id: number) => store.get(newIdsAtom).find(({ real }) => real === id)?.first ?? id;

/** Waits for the server to save a new meal. When it does not, whatever was to be done with the meal fails too. */
const realId = async (id: number) => store.get(newIdsAtom).find(({ first }) => first === id)?.arrival ?? id;

/** Adds the changes that the server has yet to confirm, to all the meals or only those of a `date`. Saved ones are already in the order of a day. */
function usePlanned() {
  const changes = useMutationState({
    filters: { mutationKey: CHANGE, status: 'pending' },
    select: ({ state }) => state.context as Preview | undefined,
  });
  const newIds = useAtomValue(newIdsAtom, { store });
  return (saved: MealDTO[], date?: string) => {
    const planned = changes.reduce((result, change) => (change ? applyPreview(result, withRealIds(change, newIds)) : result), saved);
    const wanted = date ? planned.filter((meal) => meal.date === date) : planned;
    return planned === saved ? wanted : sortBy(wanted, ({ category }) => CATEGORIES.indexOf(category));
  };
}

/** Meals of one day. */
export function useDayMeals(date: string) {
  const planned = usePlanned();
  return useQuery({ ...monthMealsQuery(date), select: (saved) => planned(saved, date) });
}

/** One meal, also when it was named before the server gave it an id. */
export function useMealOfDay(date: string, id: number) {
  const known = realIdIn(useAtomValue(newIdsAtom, { store }), id);
  return useDayMeals(date).data?.find((meal) => meal.id === known);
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
  const { data: ahead = [] } = useMealsAhead(today);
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

const suggestionQuery = (date: string, category: MealCategory) => ({
  queryKey: keys.mealSuggestion(date, category),
  queryFn: () => api.get<SuggestedRecipeDTO[]>(`/meal_suggestion?date=${date}&category=${category}`),
  // Without an answer there are simply none, and nobody waits for that.
  retry: false,
  networkMode: 'always' as const,
  // A change in the Menu makes them old at once. What is at home changes them only a bit.
  staleTime: 5 * 60_000,
});

/** Asks for the suggestions of the day that is looked at, first for the likely time, so that they are there when a dish is added to it. */
export function usePrepareSuggestions(date: string, today: string) {
  const client = useQueryClient();
  const likely = useLikelyCategory(date, today);
  useEffect(() => {
    let isOver = false;
    // Not for every day that is only passed on the way.
    const timer = setTimeout(async () => {
      for (const category of unique([likely, ...CATEGORIES])) {
        if (isOver) return;
        await client.prefetchQuery(suggestionQuery(date, category));
      }
    }, 600);
    return () => {
      isOver = true;
      clearTimeout(timer);
    };
  }, [client, date, likely]);
}

/** The server never suggests what is planned this close to the day. */
const NEAR_DAYS = 7;

/** Also after a change of the Menu, only without what has been planned since then. */
function lastSuggested(client: QueryClient, date: string, category: MealCategory) {
  const known = client.getQueryData<SuggestedRecipeDTO[]>(keys.mealSuggestion(date, category));
  const near = (client.getQueryData(monthMealsQuery(date).queryKey) ?? []).filter((meal) => Math.abs(daysUntil(meal.date, date)) <= NEAR_DAYS);
  return known?.filter(({ id }) => !near.some(({ recipe_id }) => recipe_id === id));
}

/**
 * Up to three recipes worth planning, with the time of the day they are for. The last known ones are there at once and
 * stay, and the fresh ones wait for the next time, so that a list on the screen never moves. Null for a moment, only when
 * nothing is known yet. After a change of the day or time the previous ones stay for that moment.
 */
export function useSuggestedRecipes(date: string, category: MealCategory) {
  const client = useQueryClient();
  const [suggested, setSuggested] = useState<{ category: MealCategory; recipes: SuggestedRecipeDTO[] } | null>(() => {
    const recipes = lastSuggested(client, date, category);
    return recipes ? { category, recipes } : null;
  });
  useEffect(() => {
    let isWaiting = true;
    const settle = (recipes: SuggestedRecipeDTO[]) => {
      if (!isWaiting) return;
      isWaiting = false;
      setSuggested((shown) => (shown?.category === category && isDeepEqual(shown.recipes, recipes) ? shown : { category, recipes }));
    };
    const known = lastSuggested(client, date, category);
    if (known) settle(known);
    const timer = setTimeout(() => settle([]), LONGEST_WAIT_MS);
    client.fetchQuery(suggestionQuery(date, category)).then(settle, () => settle([]));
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

const withRealIds = ({ meals, ...change }: Preview, newIds: NewMealId[]): Preview => ({
  ...change,
  meals: meals.map((meal) => ({ ...meal, id: realIdIn(newIds, meal.id) })),
});

/** What the server has just saved, so that it stays also when fresh meals cannot be fetched. */
function keep(client: QueryClient, saved: Preview) {
  const change = withRealIds(saved, store.get(newIdsAtom));
  for (const [key, meals] of client.getQueriesData<MealDTO[]>({ queryKey: [...keys.all, 'meals'] })) {
    const [, , from, to] = key as string[];
    if (!meals || from === 'suggestion') continue;
    const inRange = applyPreview(meals, change).filter(({ date }) => date >= from && date <= to);
    // Still as old as the server's answer, because the saved cache drops old ranges by that.
    const updatedAt = client.getQueryState(key)?.dataUpdatedAt;
    client.setQueryData(key, sortBy(inRange, ({ date }) => date, ({ category }) => CATEGORIES.indexOf(category)), { updatedAt });
  }
}

/** When the change ends, its preview gives way to the same meals in the cache. */
const useMealChange = <Variables, Result>(
  send: (variables: Variables) => Promise<Result>,
  preview: (variables: Variables) => Preview
) => {
  const client = useQueryClient();
  return useMutation({
    mutationKey: CHANGE,
    // One after another, so that of two quick moves of a dish the last one stays.
    scope: { id: 'meals' },
    mutationFn: send,
    onMutate: preview,
    onSuccess: (_answer, variables) => {
      keep(client, preview(variables));
      void refresh(client, 'meals');
    },
  });
};

/** A meal has either a recipe or a text. */
const contentOf = ({ recipe_id, name }: Pick<MealDTO, 'recipe_id' | 'name'>) => (recipe_id ? { recipe_id } : { title: name });

type NewMeal = Omit<MealDTO, 'id'>;

export function useCreateMeal() {
  const { mutateAsync } = useMealChange(
    ({ id: first, date, category, ...content }: MealDTO) => {
      const created = createOnce<MealDTO>('/meals', { date, category, ...contentOf(content) });
      const arrival = created.then(({ id: real }) => {
        // From now on the preview stands for the same meal as the answer, so the meal is never there twice.
        store.set(newIdsAtom, (ids) => ids.map((one) => (one.first === first ? { ...one, real } : one)));
        return real;
      });
      // Its failure is told by the mutation, also when nobody waits for the id.
      arrival.catch(() => {});
      store.set(newIdsAtom, (ids) => [{ first, arrival }, ...ids]);
      return created;
    },
    (meal) => ({ meals: [meal] })
  );
  return { mutateAsync: (meal: NewMeal) => mutateAsync({ ...meal, id: newId() }) };
}

type MealChanges = { category: MealCategory } | Pick<MealDTO, 'recipe_id' | 'name' | 'category'>;

/** Changes what a meal is or its time of the day. */
export const useUpdateMeal = () =>
  useMealChange(
    async ({ meal, changes }: { meal: MealDTO; changes: MealChanges }) =>
      api.patch<MealDTO>(`/meals/${await realId(meal.id)}`, 'name' in changes ? { category: changes.category, ...contentOf(changes) } : changes),
    ({ meal, changes }) => ({ meals: [{ ...meal, ...changes }] })
  );

export const useDeleteMeal = () =>
  useMealChange(async ({ id }: MealDTO) => api.delete(`/meals/${await realId(id)}`), (meal) => ({ meals: [meal], isDeleted: true }));

export type MealMove = { meal: MealDTO; date: string };

/** Puts meals on other days, all at once. Every one is sent with its day, so after a failure the same can be sent again. */
export function useMoveMeals() {
  const client = useQueryClient();
  return useMealChange(
    async (moves: MealMove[]) => {
      const answers = await Promise.allSettled(
        moves.map(async ({ meal, date }) => api.patch<MealDTO>(`/meals/${await realId(meal.id)}`, { date }))
      );
      const refused = answers.find((answer) => answer.status === 'rejected');
      if (!refused) return;
      // The others are already on their new days.
      void refresh(client, 'meals');
      throw refused.reason;
    },
    (moves) => ({ meals: moves.map(({ meal, date }) => ({ ...meal, date })) })
  );
}
