import type { TabId } from '@/lib/tab-signals';

/** The four tabs in their order, by the names of their folders in `app/(app)/(tabs)`. */
export const tabRoutes: Record<string, TabId> = { '(menu)': 'menu', groceries: 'list', pantry: 'home', recipes: 'recipes' };

/** `onFocus` tells which tab is open, also the first one. */
export type TabNavigatorProps = { onFocus: (tab: TabId) => void };
