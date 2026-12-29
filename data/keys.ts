import type { QueryClient } from '@tanstack/react-query';

/**
 * What the server announces as changed. The second part of every key is one of these, so that it can be refreshed.
 * `purchases` and `added` have no data of their own: they stand for everything that a tick on the list or a new thing there changes.
 */
export type Resource = 'list' | 'home' | 'purchases' | 'added' | 'meals' | 'recipes' | 'products' | 'family';

const all = ['api'] as const;

export const keys = {
  all,
  me: [...all, 'family', 'me'] as const,
  family: [...all, 'family', 'household'] as const,
  catalog: [...all, 'catalog'] as const,
  products: [...all, 'products'] as const,
  recipes: [...all, 'recipes'] as const,
  home: [...all, 'home'] as const,
  movements: (productId: number) => [...all, 'home', productId, 'movements'] as const,
  list: [...all, 'list'] as const,
  meals: (from: string, to: string) => [...all, 'meals', from, to] as const,
  mealSuggestion: (date: string, category: string) => [...all, 'meals', 'suggestion', date, category] as const,
  shopping: [...all, 'shopping'] as const,
  shoppingPreview: (until: string | null) => [...all, 'shopping', until] as const,
  /** Lives only on this phone, so nothing refreshes it. */
  shoppingDraft: ['shopping-draft'] as const,
  /** Also only on this phone. */
  cookings: ['cooking'] as const,
  cooking: (recipeId: number) => ['cooking', recipeId] as const,
};

/** The same table as in the server's InvalidationChannel: data that also shows or depends on the changed resource. */
const AFFECTED: Record<Resource, Resource[]> = {
  list: ['list'],
  home: ['home', 'list'],
  purchases: ['products', 'list', 'home'],
  added: ['products', 'list'],
  meals: ['meals', 'list', 'home'],
  recipes: ['recipes', 'meals', 'list', 'home'],
  products: ['products', 'recipes', 'list', 'home'],
  family: ['family'],
};

/**
 * Fetches exactly the named resources, as announced by the server. Shopping from the Menu is counted from all of them.
 * A fetch that still runs may bring what was there before the change, and TanStack starts another one only for data that is
 * already on a screen. There it must not be cancelled first: whoever waits for it would go on with the old data.
 */
export const invalidate = (client: QueryClient, resources: Resource[]) =>
  Promise.all(
    [...resources, 'shopping'].map(async (name) => {
      const queries = { queryKey: [...all, name] };
      await client.cancelQueries({ ...queries, predicate: (query) => query.state.data === undefined || !query.isActive() });
      await client.invalidateQueries(queries);
    })
  );

const affectedBy = (changed: Resource[]) => [...new Set(changed.flatMap((resource) => AFFECTED[resource]))];

/** After a change made on this phone. It must not depend on the live connection. */
export const refresh = (client: QueryClient, ...changed: Resource[]) => invalidate(client, affectedBy(changed));

/** Drops the answers that are on their way, for when a `refresh` follows soon. Data that is not here yet still comes. */
export const stopFetching = (client: QueryClient, ...changed: Resource[]) =>
  affectedBy(changed).forEach((name) => void client.cancelQueries({ queryKey: [...all, name], predicate: ({ state }) => state.data !== undefined }));

/** A waiting change that has just been saved stops the fetches of others (`stopFetching`), so what it stopped is fetched again. */
async function refreshFully(client: QueryClient, changed: Resource[]) {
  await refresh(client, ...changed);
  const names = affectedBy(changed);
  const isStopped = client.getQueryCache().getAll().some((query) => {
    const { isInvalidated, status, fetchStatus } = query.state;
    return names.includes(query.queryKey[1] as Resource) && query.isActive() && isInvalidated && status === 'success' && fetchStatus === 'idle';
  });
  if (isStopped) await refreshFully(client, changed);
}

const LONGEST_PULL = 8000;

/** When somebody asks for it by hand: fetches everything there is, and tells why something on the screen is still old. */
export async function fetchAgain(client: QueryClient): Promise<Error | undefined> {
  const queries = { queryKey: all };
  // Without a connection it would wait for one.
  await Promise.race([client.invalidateQueries(queries), new Promise((resolve) => setTimeout(resolve, LONGEST_PULL))]);
  const old = client.getQueryCache().findAll({ ...queries, type: 'active' }).find(({ state }) => state.isInvalidated);
  return old && (old.state.error ?? old.state.fetchFailureReason ?? new Error('No connection'));
}

const PATIENCE = 2000;

/**
 * For a change after which the screen needs the fresh data, when the answer alone does not say what is different now. The
 * change is already saved, so with a weak connection nobody waits long.
 */
export const refreshFirst = (client: QueryClient, ...changed: Resource[]) =>
  new Promise<void>((resolve) => {
    const timer = setTimeout(resolve, PATIENCE);
    void refreshFully(client, changed)
      .catch(() => {})
      .then(() => {
        clearTimeout(timer);
        resolve();
      });
  });

/** Puts what the server has answered in place of the same thing in the cache, or at the end. */
export const keepAnswer = <Thing extends { id: number }>(client: QueryClient, key: readonly unknown[], answer: Thing) =>
  client.setQueryData<Thing[]>(key, (all) =>
    all && (all.some(({ id }) => id === answer.id) ? all.map((one) => (one.id === answer.id ? answer : one)) : [...all, answer])
  );
