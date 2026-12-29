import type { QueryClient } from '@tanstack/react-query';
import { familyQuery, meQuery } from '@/data/account';
import { homeQuery } from '@/data/home';
import { listQuery } from '@/data/list';
import { mealsAheadQuery, monthMealsQuery } from '@/data/meals';
import { catalogQuery, productsQuery } from '@/data/products';
import { recipesQuery } from '@/data/recipes';

/**
 * Fetches what all the screens show, before anybody opens them. The cache on the phone keeps it, so a screen always has
 * something to show at once, also the first time and without a connection.
 */
export function fetchEverything(client: QueryClient, today: string) {
  for (const query of [meQuery, familyQuery, listQuery, homeQuery, productsQuery, recipesQuery, catalogQuery]) {
    void client.prefetchQuery(query as Parameters<QueryClient['prefetchQuery']>[0]);
  }
  for (const query of [monthMealsQuery(today), mealsAheadQuery(today)]) void client.prefetchQuery(query);
}
