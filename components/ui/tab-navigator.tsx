import { OurTabs } from '@/components/ui/our-tabs';
import { SystemTabs } from '@/components/ui/system-tabs';
import { hasLiquidGlass } from '@/hooks/use-glass';

export const TabNavigator = hasLiquidGlass ? SystemTabs : OurTabs;
