import { useTabsBottom } from '@/components/ui/bars';
import { BAR_GAP, BAR_HEIGHT, TAB_BAR_HEIGHT } from '@/constants/design';
import { useShownHome } from '@/data/home';
import type { TabId } from '@/lib/tab-signals';

/** From the bottom of the screen to the top of the bars of a tab: the tabs, and its own row above them. */
export function useAboveTabs(tab: TabId) {
  const tabs = useTabsBottom() + TAB_BAR_HEIGHT;
  const isHomeEmpty = !useShownHome().data?.length;
  const hasDock = tab === 'list' || tab === 'recipes' || (tab === 'home' && !isHomeEmpty);
  return tabs + (hasDock ? BAR_GAP + BAR_HEIGHT : 0);
}
