import type { QueryClient } from '@tanstack/react-query';

/**
 * What the server announces as changed. The second part of every key is one of these, so that it can be refreshed.
 * Only `purchases` has no data of its own: it stands for everything that a tick on the list changes.
 */
export type Resource = 'list' | 'home' | 'purchases' | 'meals' | 'recipes' | 'products' | 'family';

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
  cooking: (recipeId: number) => ['cooking', recipeId] as const,
};

/** The same table as in the server's InvalidationChannel: data that also shows or depends on the changed resource. */
const AFFECTED: Record<Resource, Resource[]> = {
  list: ['list'],
  home: ['home', 'list'],
  purchases: ['products', 'list', 'home'],
  meals: ['meals', 'list', 'home'],
  recipes: ['recipes', 'meals', 'list', 'home'],
  products: ['products', 'recipes', 'list', 'home'],
  family: ['family'],
};

/**
 * Fetches exactly the named resources, as announced by the server. Shopping from the Menu is counted from all of them.
 * A first fetch that still runs may bring what was there before the change, and TanStack would not start another one.
 */
export const invalidate = (client: QueryClient, resources: Resource[]) =>
  Promise.all(
    [...resources, 'shopping'].map(async (name) => {
      const queries = { queryKey: [...all, name] };
      await client.cancelQueries(queries);
      await client.invalidateQueries(queries);
    })
  );

/** After a change made on this phone. It must not depend on the live connection. */
export const refresh = (client: QueryClient, ...changed: Resource[]) =>
  invalidate(client, [...new Set(changed.flatMap((resource) => AFFECTED[resource]))]);
