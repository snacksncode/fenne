import { ArrowUpDown, ChevronLeft, Repeat2, Trash2 } from 'lucide-react-native';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { scheduleOnRN } from 'react-native-worklets';
import { Still } from '@/components/native/moving-view';
import { DishCard } from '@/components/menu/dish-card';
import { lower, MENU_SCALE, raise } from '@/constants/motion';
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
const ROOM = 12;
const MAX_SHIFT = 96;
const ACTIONS = 4;

const mix = (from: number, to: number, part: number) => {
  'worklet';
  return from + (to - from) * part;
};

export type Raised = {
  meal: MealDTO;
  recipe?: RecipeDTO;
  isHeld?: boolean;
  y: number;
  height: number;
  settle: (done: (y: number) => void) => void;
};
type Props = { raised: Raised; onShown: () => void; onClosed: () => void };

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
  const home = useSharedValue(startY);
  const place = useSharedValue(y);
  const panel = useSharedValue(tall);
  useEffect(() => {
    shown.set(withTiming(1, raise));
  }, [shown]);
  useEffect(() => {
    place.set(withTiming(y, raise));
    panel.set(withTiming(tall, raise));
  }, [place, panel, y, tall]);

  const leave = () => {
    setIsLeaving(true);
    shown.set(
      withTiming(0, lower, () => {
        'worklet';
        scheduleOnRN(onClosed);
      })
    );
  };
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
    { name: t('change'), Icon: Repeat2, onPress: () => openOther(() => go.addDish(meal.date, { replace: meal.id })) },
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
    transform: [{ translateY: isGone.get() ? place.get() : mix(home.get(), place.get(), shown.get()) }],
  }));
  const optionsPlace = useAnimatedStyle(() => {
    const at = isGone.get() ? place.get() : mix(home.get(), place.get(), shown.get());
    return {
      height: panel.get() + 2 * ROOM,
      opacity: shown.get(),
      transform: [{ translateY: (isAbove ? at - GAP - panel.get() : at + dishHeight + GAP) - ROOM }, { scale: mix(MENU_SCALE, 1, shown.get()) }],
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

      <Animated.View pointerEvents="box-none" style={[s.options, { transformOrigin: isAbove ? 'bottom right' : 'top right' }, optionsPlace]}>
        <Still>
          <View key={step} style={[s.step, { height: tall }, isAbove ? { bottom: ROOM } : { top: ROOM }]}>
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
