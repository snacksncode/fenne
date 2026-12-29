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
  const [isNew] = useState(isOnGuide && !recipes?.length);
  useEffect(() => {
    if (isNew) goToTab('recipes');
  }, [isNew]);
  return (
    <>
      <TabNavigator onFocus={setTab} />
      {!isCooking && <GuideOfTabs tab={tab} />}
      <Timers bottom={bottom} />
      <PortalHost />
    </>
  );
}
