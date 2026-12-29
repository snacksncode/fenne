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
  name: string;
  date: string;
  category: MealCategory;
  recipe_id: number | null;
};

export type SuggestedRecipeDTO = { id: number; name: string };

export const CATEGORIES: MealCategory[] = ['breakfast', 'lunch', 'dinner', 'snack', 'baking'];

const mealsQuery = (from: string, to: string) =>
  queryOptions({
    queryKey: keys.meals(from, to),
    queryFn: () => api.get<MealDTO[]>(`/meals?from=${from}&to=${to}`),
    staleTime: Infinity,
  });

export const mealsAheadQuery = (today: string) => mealsQuery(today, shiftMonth(today, 12));
export const useMealsAhead = (today: string) => useQuery(mealsAheadQuery(today));

export function useFindRecipeOfMeal() {
  const client = useQueryClient();
  return async (id: unknown, today: string) => {
    const meals = await client.ensureQueryData(mealsAheadQuery(today)).catch(() => []);
    return meals.find((meal) => meal.id === id)?.recipe_id;
  };
}

export const monthMealsQuery = (day: string) => {
  const { from, to } = getMonthRange(day);
  return mealsQuery(from, to);
};

export const useMeals = (from: string, to: string) =>
  useQuery({ ...mealsQuery(from, to), placeholderData: keepPreviousData });

type NewMealId = { first: number; real?: number; arrival: Promise<number> };
const newIdsAtom = atom<NewMealId[]>([]);
const store = getDefaultStore();
let lastNewId = 0;
const newId = () => --lastNewId;

const realIdIn = (newIds: NewMealId[], id: number) => newIds.find(({ first }) => first === id)?.real ?? id;

export const mealKey = (id: number) => store.get(newIdsAtom).find(({ real }) => real === id)?.first ?? id;

const realId = async (id: number) => store.get(newIdsAtom).find(({ first }) => first === id)?.arrival ?? id;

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

export function useDayMeals(date: string) {
  const planned = usePlanned();
  return useQuery({ ...monthMealsQuery(date), select: (saved) => planned(saved, date) });
}

export function useMealOfDay(date: string, id: number) {
  const known = realIdIn(useAtomValue(newIdsAtom, { store }), id);
  return useDayMeals(date).data?.find((meal) => meal.id === known);
}

export function useMonthsMeals(months: string[]) {
  const planned = usePlanned();
  const results = useQueries({ queries: months.map(monthMealsQuery) });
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

export function useLikelyCategory(date: string, today: string) {
  const { data: ahead = [] } = useMealsAhead(today);
  const { data: planned = [] } = useDayMeals(date);
  const byUse = sortBy(
    CATEGORIES,
    [(category) => ahead.filter((meal) => meal.category === category).length, 'desc'],
    [(category) => category === 'lunch', 'desc']
  );
  return byUse.find((category) => !planned.some((meal) => meal.category === category)) ?? byUse[0];
}

const LONGEST_WAIT_MS = 400;

const suggestionQuery = (date: string, category: MealCategory) => ({
  queryKey: keys.mealSuggestion(date, category),
  queryFn: () => api.get<SuggestedRecipeDTO[]>(`/meal_suggestion?date=${date}&category=${category}`),
  retry: false,
  networkMode: 'always' as const,
  staleTime: 5 * 60_000,
});

export function usePrepareSuggestions(date: string, today: string) {
  const client = useQueryClient();
  const likely = useLikelyCategory(date, today);
  useEffect(() => {
    let isOver = false;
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

const NEAR_DAYS = 7;

function lastSuggested(client: QueryClient, date: string, category: MealCategory) {
  const known = client.getQueryData<SuggestedRecipeDTO[]>(keys.mealSuggestion(date, category));
  const near = (client.getQueryData(monthMealsQuery(date).queryKey) ?? []).filter((meal) => Math.abs(daysUntil(meal.date, date)) <= NEAR_DAYS);
  return known?.filter(({ id }) => !near.some(({ recipe_id }) => recipe_id === id));
}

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

type Preview = { meals: MealDTO[]; isDeleted?: boolean };

const applyPreview = (saved: MealDTO[], { meals, isDeleted }: Preview) => [
  ...saved.filter(({ id }) => !meals.some((meal) => meal.id === id)),
  ...(isDeleted ? [] : meals),
];

const withRealIds = ({ meals, ...change }: Preview, newIds: NewMealId[]): Preview => ({
  ...change,
  meals: meals.map((meal) => ({ ...meal, id: realIdIn(newIds, meal.id) })),
});

function keep(client: QueryClient, saved: Preview) {
  const change = withRealIds(saved, store.get(newIdsAtom));
  for (const [key, meals] of client.getQueriesData<MealDTO[]>({ queryKey: [...keys.all, 'meals'] })) {
    const [, , from, to] = key as string[];
    if (!meals || from === 'suggestion') continue;
    const inRange = applyPreview(meals, change).filter(({ date }) => date >= from && date <= to);
    const updatedAt = client.getQueryState(key)?.dataUpdatedAt;
    client.setQueryData(key, sortBy(inRange, ({ date }) => date, ({ category }) => CATEGORIES.indexOf(category)), { updatedAt });
  }
}

const useMealChange = <Variables, Result>(
  send: (variables: Variables) => Promise<Result>,
  preview: (variables: Variables) => Preview
) => {
  const client = useQueryClient();
  return useMutation({
    mutationKey: CHANGE,
    scope: { id: 'meals' },
    mutationFn: send,
    onMutate: preview,
    onSuccess: (_answer, variables) => {
      keep(client, preview(variables));
      void refresh(client, 'meals');
    },
  });
};

const contentOf = ({ recipe_id, name }: Pick<MealDTO, 'recipe_id' | 'name'>) => (recipe_id ? { recipe_id } : { title: name });

type NewMeal = Omit<MealDTO, 'id'>;

export function useCreateMeal() {
  const { mutateAsync } = useMealChange(
    ({ id: first, date, category, ...content }: MealDTO) => {
      const created = createOnce<MealDTO>('/meals', { date, category, ...contentOf(content) });
      const arrival = created.then(({ id: real }) => {
        store.set(newIdsAtom, (ids) => ids.map((one) => (one.first === first ? { ...one, real } : one)));
        return real;
      });
      arrival.catch(() => {});
      store.set(newIdsAtom, (ids) => [{ first, arrival }, ...ids]);
      return created;
    },
    (meal) => ({ meals: [meal] })
  );
  return { mutateAsync: (meal: NewMeal) => mutateAsync({ ...meal, id: newId() }) };
}

type MealChanges = { category: MealCategory } | Pick<MealDTO, 'recipe_id' | 'name' | 'category'>;

export const useUpdateMeal = () =>
  useMealChange(
    async ({ meal, changes }: { meal: MealDTO; changes: MealChanges }) =>
      api.patch<MealDTO>(`/meals/${await realId(meal.id)}`, 'name' in changes ? { category: changes.category, ...contentOf(changes) } : changes),
    ({ meal, changes }) => ({ meals: [{ ...meal, ...changes }] })
  );

export const useDeleteMeal = () =>
  useMealChange(async ({ id }: MealDTO) => api.delete(`/meals/${await realId(id)}`), (meal) => ({ meals: [meal], isDeleted: true }));

export type MealMove = { meal: MealDTO; date: string };

export function useMoveMeals() {
  const client = useQueryClient();
  return useMealChange(
    async (moves: MealMove[]) => {
      const answers = await Promise.allSettled(
        moves.map(async ({ meal, date }) => api.patch<MealDTO>(`/meals/${await realId(meal.id)}`, { date }))
      );
      const refused = answers.find((answer) => answer.status === 'rejected');
      if (!refused) return;
      void refresh(client, 'meals');
      throw refused.reason;
    },
    (moves) => ({ meals: moves.map(({ meal, date }) => ({ ...meal, date })) })
  );
}
