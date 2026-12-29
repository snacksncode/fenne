import type { QueryClient } from '@tanstack/react-query';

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
  shoppingDraft: ['shopping-draft'] as const,
  cookings: ['cooking'] as const,
  cooking: (recipeId: number) => ['cooking', recipeId] as const,
};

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

export const invalidate = (client: QueryClient, resources: Resource[]) =>
  Promise.all(
    [...resources, 'shopping'].map(async (name) => {
      const queries = { queryKey: [...all, name] };
      await client.cancelQueries({ ...queries, predicate: (query) => query.state.data === undefined || !query.isActive() });
      await client.invalidateQueries(queries);
    })
  );

const affectedBy = (changed: Resource[]) => [...new Set(changed.flatMap((resource) => AFFECTED[resource]))];

export const refresh = (client: QueryClient, ...changed: Resource[]) => invalidate(client, affectedBy(changed));

export const stopFetching = (client: QueryClient, ...changed: Resource[]) =>
  affectedBy(changed).forEach((name) => void client.cancelQueries({ queryKey: [...all, name], predicate: ({ state }) => state.data !== undefined }));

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

export async function fetchAgain(client: QueryClient): Promise<Error | undefined> {
  const queries = { queryKey: all };
  await Promise.race([client.invalidateQueries(queries), new Promise((resolve) => setTimeout(resolve, LONGEST_PULL))]);
  const old = client.getQueryCache().findAll({ ...queries, type: 'active' }).find(({ state }) => state.isInvalidated);
  return old && (old.state.error ?? old.state.fetchFailureReason ?? new Error('No connection'));
}

const PATIENCE = 2000;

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

export const keepAnswer = <Thing extends { id: number }>(client: QueryClient, key: readonly unknown[], answer: Thing) =>
  client.setQueryData<Thing[]>(key, (all) =>
    all && (all.some(({ id }) => id === answer.id) ? all.map((one) => (one.id === answer.id ? answer : one)) : [...all, answer])
  );
