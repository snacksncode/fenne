import { notifyManager, type QueryClient, queryOptions, useQuery, useQueryClient } from '@tanstack/react-query';
import { nanoid } from 'nanoid/non-secure';
import { useSyncExternalStore } from 'react';
import { sortBy } from 'remeda';
import { keys } from '@/data/keys';
import type { RecipeDTO } from '@/data/recipes';
import { cancelTimer, scheduleTimer } from '@/lib/cooking-timers';
import type { Paragraph, Timer } from '@/lib/recipe-text';
import { rememberLast } from '@/utils/remember-last';

export type CookingTimer = {
  id: string;
  recipe: { id: number; name: string };
  paragraph: string;
  start: number;
  name: string;
  short: string;
  endsAt: number | null;
  left?: number;
};

type Cooking = {
  startedAt: number;
  timers: CookingTimer[];
};

const COOKING_TIME = 12 * 60 * 60 * 1000;

const isRunning = ({ endsAt }: CookingTimer) => endsAt !== null && endsAt > Date.now();

const newCooking = (timers: CookingTimer[] = []): Cooking => ({ startedAt: Date.now(), timers });

const isToday = ({ startedAt }: Cooking) => Date.now() - startedAt < COOKING_TIME;
const timersOf = (cooking: Cooking) => (isToday(cooking) ? cooking.timers : cooking.timers.filter(isRunning));

const cookingQuery = (recipeId: number) =>
  queryOptions({
    queryKey: keys.cooking(recipeId),
    queryFn: ({ client }) => {
      const cooking = client.getQueryData<Cooking>(keys.cooking(recipeId));
      return cooking && isToday(cooking) ? cooking : newCooking(cooking && timersOf(cooking));
    },
    networkMode: 'always',
  });

const LOOSE_END = /(?:[\s,.;:]+|\s(?:na|przez|po|ok|około|for|about|another|jeszcze|kolejne))+$/i;

const change = (client: QueryClient, recipeId: number, next: (cooking: Cooking) => Partial<Cooking>) =>
  client.setQueryData<Cooking>(keys.cooking(recipeId), (current = newCooking()) => ({ ...current, ...next(current) }));

const replace = (client: QueryClient, old: CookingTimer, next: CookingTimer) =>
  change(client, old.recipe.id, ({ timers }) => ({ timers: timers.map((other) => (other.id === old.id ? next : other)) }));

function run(client: QueryClient, { recipe, paragraph, start, name, short }: Omit<CookingTimer, 'id' | 'endsAt' | 'left'>, time: number, old?: CookingTimer) {
  const next = { id: nanoid(), recipe, paragraph, start, name, short, endsAt: Date.now() + time };
  if (old) replace(client, old, next);
  else change(client, recipe.id, ({ timers }) => ({ timers: [...timers, next] }));
  void scheduleTimer(next);
}
const resume = (client: QueryClient, timer: CookingTimer) => run(client, timer, timer.left ?? 0, timer);

const inOrder = (timers: CookingTimer[]) => sortBy(timers, ({ endsAt }) => endsAt ?? Infinity, ({ left = 0 }) => left);
const allTimers = rememberLast((...cookings: Cooking[]) => inOrder(cookings.flatMap(timersOf)));
const readTimers = (client: QueryClient) => allTimers(...client.getQueriesData<Cooking>({ queryKey: keys.cookings }).flatMap(([, cooking]) => cooking ?? []));

export function useTimers() {
  const client = useQueryClient();
  const timers = useSyncExternalStore(
    (listener) => {
      const tell = notifyManager.batchCalls(listener);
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

export function useCooking({ id, name }: Pick<RecipeDTO, 'id' | 'name'>) {
  const client = useQueryClient();
  const { data } = useQuery(cookingQuery(id));

  return {
    timers: data ? timersOf(data) : [],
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
