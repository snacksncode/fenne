import { OurTabs } from '@/components/ui/our-tabs';
import { SystemTabs } from '@/components/ui/system-tabs';
import { hasLiquidGlass } from '@/hooks/use-glass';

/** The four tabs. Without Liquid Glass the system's bar is wide and flat, and it lies on what we keep above it. */
export const TabNavigator = hasLiquidGlass ? SystemTabs : OurTabs;
