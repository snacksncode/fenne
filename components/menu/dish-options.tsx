import { ArrowUpDown, ChevronLeft, Pencil, Trash2 } from 'lucide-react-native';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSequence, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { scheduleOnRN } from 'react-native-worklets';
import { Still } from '@/components/native/moving-view';
import { DishCard, RAISING } from '@/components/menu/dish-card';
import { out } from '@/constants/motion';
import { useMealChanges } from '@/hooks/use-meal-changes';
import { useTabsBottom } from '@/components/ui/bars';
import { mealIcons } from '@/components/ui/meal-icons';
import { type Option, OptionRows, tallOf } from '@/components/ui/options';
import { MARGIN, TAB_BAR_HEIGHT } from '@/constants/design';
import { CATEGORIES, type MealDTO } from '@/data/meals';
import type { MealCategory, RecipeDTO } from '@/data/recipes';
import { useBackButton } from '@/hooks/use-back-button';
import { useColors, useMealColors } from '@/hooks/use-styles';
import { haptics } from '@/lib/haptics';
import { go } from '@/lib/navigation';

const GAP = 12;
/** Around the options, which are cut while their number changes. They get larger under the finger. */
const ROOM = 12;
/** The menu is under the dish unless the dish would have to move up by more than this. */
const MAX_SHIFT = 96;
const ACTIONS = 4;

const mix = (from: number, to: number, part: number) => {
  'worklet';
  return from + (to - from) * part;
};

export type Raised = {
  meal: MealDTO;
  recipe?: RecipeDTO;
  /** Opened with the dots, not with a long press. */
  isHeld?: boolean;
  /** Where it is in the window. */
  y: number;
  height: number;
  /** Tells where its card is after its time has been changed, once that is known. */
  settle: (done: (y: number) => void) => void;
};
type Props = { raised: Raised; onShown: () => void; onClosed: () => void };

/** The dish above the dimmed screen, with what can be done with it. */
export function DishOptions({ raised: { meal, recipe, isHeld, y: startY, height: dishHeight, settle }, onShown, onClosed }: Props) {
  const { t } = useTranslation(['meals', 'common']);
  const c = useColors();
  const colors = useMealColors();
  const { changeCategory, remove } = useMealChanges();
  const { height } = useWindowDimensions();
  const { top } = useSafeAreaInsets();
  const tabs = useTabsBottom() + TAB_BAR_HEIGHT;
  const [step, setStep] = useState<'actions' | 'time'>('actions');
  const [category, setCategory] = useState(meal.category);
  const [isLeaving, setIsLeaving] = useState(false);
  const name = meal.name.trim();

  // Everything stays between the top of the screen and the tabs.
  const lowest = height - tabs - GAP;
  const most = lowest - top - GAP - dishHeight;
  const under = (tall: number) => Math.max(top, Math.min(startY, lowest - tall - GAP - dishHeight));
  const over = (tall: number) => Math.min(lowest - dishHeight, Math.max(startY, top + tall + GAP));
  const isAbove = startY - under(Math.min(tallOf(ACTIONS, true), most)) > MAX_SHIFT;
  const count = step === 'actions' ? ACTIONS : 1 + CATEGORIES.length;
  const tall = Math.min(tallOf(count, true), most);
  const y = isAbove ? over(tall) : under(tall);

  const shown = useSharedValue(0);
  const isGone = useSharedValue(false);
  const pop = useSharedValue(1);
  /** Its place in the Menu, where it comes from and goes back to. */
  const home = useSharedValue(startY);
  const place = useSharedValue(y);
  const panel = useSharedValue(tall);
  useEffect(() => {
    shown.set(withTiming(1, RAISING));
    pop.set(withSequence(withTiming(1.03, { duration: 130 }), withTiming(1, RAISING)));
  }, [shown, pop]);
  useEffect(() => {
    place.set(withTiming(y, RAISING));
    panel.set(withTiming(tall, RAISING));
  }, [place, panel, y, tall]);

  const leave = () => {
    setIsLeaving(true);
    shown.set(
      withTiming(0, { duration: 220, easing: out }, () => {
        'worklet';
        scheduleOnRN(onClosed);
      })
    );
  };
  // While it goes away, back does nothing.
  useBackButton(true, () => {
    if (isLeaving) return;
    if (step === 'time') setStep('actions');
    else leave();
  });
  const choose = (next: MealCategory) => {
    if (next === category) return leave();
    haptics.select();
    setIsLeaving(true);
    setCategory(next);
    settle((to) => {
      home.set(to);
      leave();
    });
    void changeCategory(meal, next);
  };
  const takeAway = () => {
    isGone.set(true);
    void remove(meal);
    leave();
  };
  const openOther = (open: () => void) => {
    leave();
    open();
  };

  const actions: Option[] = [
    { name: t('move'), Icon: ArrowUpDown, onPress: () => openOther(() => go.arrange(meal.date, meal.id)) },
    { name: t('category'), Icon: mealIcons[category], color: colors[category].onTile, value: t(`categories.${category}`).toLocaleLowerCase(), onPress: () => setStep('time') },
    { name: t('change'), Icon: Pencil, onPress: () => openOther(() => go.addDish(meal.date, { replace: meal.id })) },
    { name: t('remove'), Icon: Trash2, isDestructive: true, onPress: takeAway },
  ];
  const times: Option[] = [
    { name: t('category'), label: `${t('category')}, ${t('common:back')}`, Icon: ChevronLeft, color: c.onSurfaceMuted, onPress: () => setStep('actions') },
    ...CATEGORIES.map((one) => ({ name: t(`categories.${one}`), Icon: mealIcons[one], color: colors[one].onTile, isChosen: one === category, onPress: () => choose(one) })),
  ];
  const rows = <OptionRows isCompact options={step === 'actions' ? actions : times} />;

  const dim = useAnimatedStyle(() => ({ opacity: shown.get() }));
  const dish = useAnimatedStyle(() => ({
    opacity: isGone.get() ? shown.get() : 1,
    transform: [{ translateY: isGone.get() ? place.get() : mix(home.get(), place.get(), shown.get()) }, { scale: pop.get() }],
  }));
  const optionsPlace = useAnimatedStyle(() => {
    const at = isGone.get() ? place.get() : mix(home.get(), place.get(), shown.get());
    return {
      height: panel.get() + 2 * ROOM,
      // Only its size: iOS does not draw glass that is partly transparent.
      transform: [{ translateY: (isAbove ? at - GAP - panel.get() : at + dishHeight + GAP) - ROOM }, { scale: shown.get() }],
    };
  });

  return (
    <View pointerEvents={isLeaving ? 'none' : 'auto'} accessibilityViewIsModal onAccessibilityEscape={leave} style={StyleSheet.absoluteFill}>
      <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: c.scrim }, dim]}>
        <Pressable accessibilityRole="button" accessibilityLabel={t('common:close')} onPress={leave} style={{ flex: 1 }} />
      </Animated.View>

      <Animated.View onLayout={onShown} style={[s.dish, dish]}>
        <DishCard name={name} category={category} recipe={recipe} onPress={leave} onMore={leave} raised={{ isOpen: !isLeaving, isHeld }} />
      </Animated.View>

      <Animated.View pointerEvents="box-none" style={[s.options, { transformOrigin: isAbove ? 'bottom' : 'top' }, optionsPlace]}>
        <Still>
          <View key={step} style={[s.step, { height: tall }, isAbove ? { bottom: ROOM } : { top: ROOM }]}>
            {/* Scrolls only where the phone is too small for all of them, because iOS blurs the top of what scrolls. */}
            {tall < tallOf(count, true) ? <ScrollView alwaysBounceVertical={false} showsVerticalScrollIndicator={false}>{rows}</ScrollView> : rows}
          </View>
        </Still>
      </Animated.View>
    </View>
  );
}

const s = StyleSheet.create({
  dish: { position: 'absolute', top: 0, left: MARGIN, right: MARGIN },
  options: { position: 'absolute', top: 0, left: MARGIN - ROOM, right: MARGIN - ROOM, overflow: 'hidden' },
  step: { position: 'absolute', left: ROOM, right: ROOM },
});
