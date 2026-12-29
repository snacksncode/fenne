import type { TabId } from '@/lib/tab-signals';

export const tabRoutes: Record<string, TabId> = { '(menu)': 'menu', groceries: 'list', pantry: 'home', recipes: 'recipes' };

export type TabNavigatorProps = { onFocus: (tab: TabId) => void };
