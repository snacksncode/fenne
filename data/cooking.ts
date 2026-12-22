import { queryOptions, useQuery, useQueryClient } from '@tanstack/react-query';
import { nanoid } from 'nanoid/non-secure';
import { clamp } from 'remeda';
import { keys } from '@/data/keys';
import type { RecipeDTO } from '@/data/recipes';
import { cancelTimer, scheduleTimer } from '@/lib/cooking-timers';
import { recipeSteps, type Timer } from '@/lib/recipe-steps';

/** A timer that was started. After its time it stays until somebody puts it away. */
export type CookingTimer = {
  id: string;
  /** The step and the place in its text where it was started. */
  step: number;
  start: number;
  text: string;
  endsAt: number;
};

/** Where somebody is in a recipe. It lives only on this phone. */
type Cooking = {
  startedAt: number;
  step: number;
  /** Ids of the ingredients that are already used or prepared. */
  checked: number[];
  timers: CookingTimer[];
};

/** Tomorrow the same recipe starts from the beginning. */
const COOKING_TIME = 12 * 60 * 60 * 1000;

const isRunning = ({ endsAt }: CookingTimer) => endsAt > Date.now();

const newCooking = (timers: CookingTimer[] = []): Cooking => ({ startedAt: Date.now(), step: 0, checked: [], timers });

// In the cache, so it outlives closing the app but not signing out or moving to another household.
const cookingQuery = (recipeId: number) =>
  queryOptions({
    queryKey: keys.cooking(recipeId),
    queryFn: ({ client }) => {
      const cooking = client.getQueryData<Cooking>(keys.cooking(recipeId));
      return cooking && Date.now() - cooking.startedAt < COOKING_TIME ? cooking : newCooking(cooking?.timers.filter(isRunning));
    },
    networkMode: 'always',
  });

/** Cooking takes nothing from the household. The night after the planned day does. */
export function useCooking({ id, name, notes }: Pick<RecipeDTO, 'id' | 'name' | 'notes'>) {
  const client = useQueryClient();
  const { data: cooking, isFetchedAfterMount } = useQuery(cookingQuery(id));
  const steps = recipeSteps(notes);
  const last = Math.max(steps.length - 1, 0);
  // Somebody may have shortened the recipe in the meantime.
  const index = clamp(cooking?.step ?? 0, { max: last });

  const change = (next: (cooking: Cooking) => Partial<Cooking>) =>
    client.setQueryData<Cooking>(keys.cooking(id), (current = newCooking()) => ({ ...current, ...next(current) }));

  return {
    isReady: isFetchedAfterMount,
    steps,
    index,
    /** Empty when the recipe has only ingredients. */
    step: steps.at(index) ?? null,
    isLast: index === last,
    goTo: (step: number) => change(() => ({ step: clamp(step, { min: 0, max: last }) })),

    checked: cooking?.checked ?? [],
    toggle: (ingredientId: number) =>
      change(({ checked }) => ({
        checked: checked.includes(ingredientId) ? checked.filter((other) => other !== ingredientId) : [...checked, ingredientId],
      })),

    timers: cooking?.timers ?? [],
    /** "10–12 min" ends after 10, because that is when to look. A touch does nothing while the same one is running. */
    start: ({ start, text, seconds }: Timer) => {
      const isSame = (other: CookingTimer) => other.step === index && other.start === start;
      const { timers = [] } = client.getQueryData<Cooking>(keys.cooking(id)) ?? {};
      if (timers.some((other) => isSame(other) && isRunning(other))) return;
      const timer = { id: nanoid(), step: index, start, text, endsAt: Date.now() + seconds * 1000 };
      change(() => ({ timers: [...timers.filter((other) => !isSame(other)), timer] }));
      void scheduleTimer({ ...timer, recipe: { id, name } });
    },
    stop: (timerId: string) => {
      change(({ timers }) => ({ timers: timers.filter((other) => other.id !== timerId) }));
      void cancelTimer(timerId);
    },
    /** The next time starts from the beginning. What is still in the oven keeps its timer. */
    finish: () => change(({ timers }) => newCooking(timers.filter(isRunning))),
  };
}
