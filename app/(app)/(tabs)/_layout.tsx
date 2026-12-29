import { useEffect, useState } from 'react';
import { GuideOfTabs } from '@/components/guide/guide-of-tabs';
import { useAboveTabs } from '@/components/ui/above-tabs';
import { PortalHost } from '@/components/ui/portal';
import { TabNavigator } from '@/components/ui/tab-navigator';
import { Timers, useTimersHeight } from '@/components/ui/timers';
import { useRecipes } from '@/data/recipes';
import { useGuideState } from '@/lib/guide';
import { goToTab } from '@/lib/navigation';
import type { TabId } from '@/lib/tab-signals';

export default function TabsLayout() {
  const { data: recipes } = useRecipes();
  const [tab, setTab] = useState<TabId>('menu');
  const bottom = useAboveTabs(tab);
  const isCooking = useTimersHeight() > 0;
  const isOnGuide = useGuideState() === 'on';
  // Somebody new begins with the first recipe, not with an empty Menu.
  const [isNew] = useState(isOnGuide && !recipes?.length);
  useEffect(() => {
    if (isNew) goToTab('recipes');
  }, [isNew]);
  return (
    <>
      <TabNavigator onFocus={setTab} />
      {/* They stand in the same place, and what is on the stove cannot wait. */}
      {!isCooking && <GuideOfTabs tab={tab} />}
      <Timers bottom={bottom} />
      <PortalHost />
    </>
  );
}
