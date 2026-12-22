import { keepPreviousData, queryOptions, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { keys, refresh } from '@/data/keys';
import type { MealCategory } from '@/data/recipes';
import { shiftMonth } from '@/date-tools';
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

/** The same recipe for the second time in a week, or the same food for the third. */
export type RepeatDTO = {
  kind: 'recipe' | 'makaron' | 'ryz' | 'ziemniaki' | 'kurczak' | 'wolowina' | 'wieprzowina' | 'ryba';
  number: number;
};

export type PlannedMealDTO = MealDTO & { repeats: RepeatDTO[] };

export type MealSuggestionDTO = {
  recipe: { id: number; name: string };
  reason: 'finishes_pack' | 'at_home' | 'long_ago' | 'never_planned';
  /** The one whose pack the recipe finishes. */
  product: { id: number; name: string } | null;
};

/** A meal has either a recipe or a text. */
type MealContent = { recipe_id: number; title?: never } | { title: string; recipe_id?: never };
type MealPlace = { date: string; category: MealCategory };

const mealsQuery = (from: string, to: string) =>
  queryOptions({
    queryKey: keys.meals(from, to),
    queryFn: () => api.get<PlannedMealDTO[]>(`/meals?from=${from}&to=${to}`),
    staleTime: Infinity,
  });

/** Everything planned from today on. */
export const mealsAheadQuery = (today: string) => mealsQuery(today, shiftMonth(today, 3));

/** Meals of the days from `from` to `to`, in order. Earlier days stay visible while a wider range loads. */
export const useMeals = (from: string, to: string) =>
  useQuery({ ...mealsQuery(from, to), placeholderData: keepPreviousData });

/** One idea for an empty place in the Menu; null when nothing fits. It depends on what is at home, so it is asked for every time. */
export const useMealSuggestion = ({ date, category }: MealPlace) =>
  useQuery({
    queryKey: keys.mealSuggestion(date, category),
    queryFn: () => api.get<MealSuggestionDTO | null>(`/meal_suggestion?date=${date}&category=${category}`),
  });

const useMealChange = <Variables, Result>(send: (variables: Variables) => Promise<Result>) => {
  const client = useQueryClient();
  return useMutation({ mutationFn: send, onSuccess: () => refresh(client, 'meals') });
};

export const useCreateMeal = () =>
  useMealChange((meal: MealPlace & MealContent) => createOnce<MealDTO>('/meals', meal));

/** Moves a meal or changes what it is. To undo, send the previous values. */
export const useUpdateMeal = () =>
  useMealChange(({ id, ...changes }: { id: number } & Partial<MealPlace> & (MealContent | { recipe_id?: never; title?: never })) =>
    api.patch<MealDTO>(`/meals/${id}`, changes)
  );

export const useDeleteMeal = () => useMealChange((id: number) => api.delete(`/meals/${id}`));

export const useRestoreMeal = () => useMealChange((id: number) => api.post<MealDTO>(`/meals/${id}/restore`));

/** Two meals change places. Swapping them again undoes it. */
export const useSwapMeals = () =>
  useMealChange((meal_ids: [number, number]) => api.post<[MealDTO, MealDTO]>('/meals/swap', { meal_ids }));
