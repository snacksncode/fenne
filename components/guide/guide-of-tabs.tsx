import { useReanimatedKeyboardAnimation } from 'react-native-keyboard-controller';
import { useAnimatedStyle } from 'react-native-reanimated';
import { GUIDE_HEIGHT, GuideBar } from '@/components/guide/guide-bar';
import { useAboveTabs } from '@/components/ui/above-tabs';
import { BAR_GAP } from '@/constants/design';
import { useGuide } from '@/hooks/use-guide';
import { useToday } from '@/hooks/use-today';
import { go, goToTab } from '@/lib/navigation';
import type { TabId } from '@/lib/tab-signals';

/** Right above the tabs or the row above them, on all four. It goes away with the tabs under the keyboard. */
export function GuideOfTabs({ tab }: { tab: TabId }) {
  const guide = useGuide();
  const today = useToday();
  const bottom = useAboveTabs(tab) + BAR_GAP;
  const { progress } = useReanimatedKeyboardAnimation();
  const away = useAnimatedStyle(() => ({ transform: [{ translateY: progress.get() * (bottom + GUIDE_HEIGHT + 20) }] }));
  // There the recipe itself is on the screen.
  if (!guide || (guide.step === 'recipe' && tab === 'recipes')) return null;
  const { step, recipe } = guide;
  const next = () => {
    if (step === 'recipe') goToTab('recipes');
    if (step === 'plan') {
      if (tab === 'menu') go.addDish(today);
      else goToTab('menu');
    }
    if (step === 'shop') go.shopping();
  };
  return <GuideBar step={step} recipe={recipe} bottom={bottom} away={away} onPress={next} />;
}
