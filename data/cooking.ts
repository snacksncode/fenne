import { notifyManager, type QueryClient, queryOptions, useQuery, useQueryClient } from '@tanstack/react-query';
import { nanoid } from 'nanoid/non-secure';
import { useSyncExternalStore } from 'react';
import { sortBy } from 'remeda';
import { keys } from '@/data/keys';
import type { RecipeDTO } from '@/data/recipes';
import { cancelTimer, scheduleTimer } from '@/lib/cooking-timers';
import type { Paragraph, Timer } from '@/lib/recipe-text';
import { rememberLast } from '@/utils/remember-last';

/** A timer that was started. After its time it stays until somebody puts it away. */
export type CookingTimer = {
  id: string;
  recipe: { id: number; name: string };
  /** The key of the paragraph and the place in its text where it was started. */
  paragraph: string;
  start: number;
  /** What it is for, e.g. "Masa: gotuj 25 minut", and shorter without the time: "Masa: gotuj". */
  name: string;
  short: string;
  /** Empty when it is paused. */
  endsAt: number | null;
  /** In milliseconds. Only of a paused one. */
  left?: number;
};

/** The timers of one recipe. They live only on this phone. */
type Cooking = {
  startedAt: number;
  timers: CookingTimer[];
};

/** Tomorrow the same recipe starts from the beginning. */
const COOKING_TIME = 12 * 60 * 60 * 1000;

const isRunning = ({ endsAt }: CookingTimer) => endsAt !== null && endsAt > Date.now();

const newCooking = (timers: CookingTimer[] = []): Cooking => ({ startedAt: Date.now(), timers });

const isToday = ({ startedAt }: Cooking) => Date.now() - startedAt < COOKING_TIME;
/** What still counts goes on also the next day. */
const timersOf = (cooking: Cooking) => (isToday(cooking) ? cooking.timers : cooking.timers.filter(isRunning));

// In the cache, so it outlives closing the app but not signing out or moving to another household.
const cookingQuery = (recipeId: number) =>
  queryOptions({
    queryKey: keys.cooking(recipeId),
    queryFn: ({ client }) => {
      const cooking = client.getQueryData<Cooking>(keys.cooking(recipeId));
      return cooking && isToday(cooking) ? cooking : newCooking(cooking && timersOf(cooking));
    },
    networkMode: 'always',
  });

/** "Odstaw na 10 minut" without its time. */
const LOOSE_END = /(?:[\s,.;:]+|\s(?:na|przez|po|ok|około|for|about|another|jeszcze|kolejne))+$/i;

const change = (client: QueryClient, recipeId: number, next: (cooking: Cooking) => Partial<Cooking>) =>
  client.setQueryData<Cooking>(keys.cooking(recipeId), (current = newCooking()) => ({ ...current, ...next(current) }));

const replace = (client: QueryClient, old: CookingTimer, next: CookingTimer) =>
  change(client, old.recipe.id, ({ timers }) => ({ timers: timers.map((other) => (other.id === old.id ? next : other)) }));

/** Always with a new id, because a cancelled notification may still be on its way. */
function run(client: QueryClient, { recipe, paragraph, start, name, short }: Omit<CookingTimer, 'id' | 'endsAt' | 'left'>, time: number, old?: CookingTimer) {
  const next = { id: nanoid(), recipe, paragraph, start, name, short, endsAt: Date.now() + time };
  if (old) replace(client, old, next);
  else change(client, recipe.id, ({ timers }) => ({ timers: [...timers, next] }));
  void scheduleTimer(next);
}
const resume = (client: QueryClient, timer: CookingTimer) => run(client, timer, timer.left ?? 0, timer);

/** The one that ends first is the first, and before it the ones that have ended. The paused ones wait at the end. */
const inOrder = (timers: CookingTimer[]) => sortBy(timers, ({ endsAt }) => endsAt ?? Infinity, ({ left = 0 }) => left);
/** The same list for as long as no cooking has changed. */
const allTimers = rememberLast((...cookings: Cooking[]) => inOrder(cookings.flatMap(timersOf)));
const readTimers = (client: QueryClient) => allTimers(...client.getQueriesData<Cooking>({ queryKey: keys.cookings }).flatMap(([, cooking]) => cooking ?? []));

/** The timers of everything that is being cooked. */
export function useTimers() {
  const client = useQueryClient();
  const timers = useSyncExternalStore(
    (listener) => {
      const tell = notifyManager.batchCalls(listener);
      // Every other answer of the server passes here too.
      return client.getQueryCache().subscribe(({ query: { queryKey } }) => {
        if (queryKey[0] === keys.cookings[0]) tell();
      });
    },
    () => readTimers(client),
  );
  return {
    timers,
    pause: (timer: CookingTimer) => {
      if (!isRunning(timer)) return;
      replace(client, timer, { ...timer, endsAt: null, left: timer.endsAt! - Date.now() });
      void cancelTimer(timer.id);
    },
    resume: (timer: CookingTimer) => resume(client, timer),
    stop: ({ id, recipe }: CookingTimer) => {
      change(client, recipe.id, ({ timers: all }) => ({ timers: all.filter((other) => other.id !== id) }));
      void cancelTimer(id);
    },
  };
}

/** Cooking takes nothing from the household. The night after the planned day does. */
export function useCooking({ id, name }: Pick<RecipeDTO, 'id' | 'name'>) {
  const client = useQueryClient();
  const { data } = useQuery(cookingQuery(id));

  return {
    /** Only of this recipe. */
    timers: data ? timersOf(data) : [],
    /** "10–12 min" ends after 10, because that is when to look. One that counts is left alone and a paused one goes on. Says whether it did anything. */
    start: ({ key, section }: Pick<Paragraph, 'key' | 'section'>, { start, text, seconds, name: what = text }: Pick<Timer, 'start' | 'text' | 'seconds'> & { name?: string }) => {
      const { timers = [] } = client.getQueryData<Cooking>(keys.cooking(id)) ?? {};
      const old = timers.find((other) => other.paragraph === key && other.start === start);
      if (old && isRunning(old)) return false;
      if (old?.endsAt === null) {
        resume(client, old);
        return true;
      }
      const named = (words: string) => (section ? `${section}: ${words.charAt(0).toLowerCase()}${words.slice(1)}` : words.charAt(0).toUpperCase() + words.slice(1));
      const short = what.replace(text, '').replace(/\s+/g, ' ').replace(LOOSE_END, '').trim() || what;
      run(client, { recipe: { id, name }, paragraph: key, start, name: named(what), short: named(short) }, seconds * 1000, old);
      return true;
    },
  };
}
