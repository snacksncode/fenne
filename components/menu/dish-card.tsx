import { Ellipsis, Plus, X } from 'lucide-react-native';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { Rect, Svg } from 'react-native-svg';
import { DishPaper } from '@/components/ui/dish-paper';
import { Glass } from '@/components/native/glass';
import { GlassTouch } from '@/components/native/glass-touch';
import { Text } from '@/components/native/text';
import { Touch } from '@/components/native/touch';
import { mealIcons } from '@/components/ui/meal-icons';
import { Pattern } from '@/components/ui/pattern';
import { PILL } from '@/components/ui/time-chip';
import { free, mealOnPhoto, mixed, onPhoto, photoPill } from '@/constants/colors';
import { CARD_RADIUS, MARGIN } from '@/constants/design';
import { out } from '@/constants/motion';
import type { MealCategory, RecipeDTO } from '@/data/recipes';
import { useCard, useColors, useMealColors } from '@/hooks/use-styles';
import type { Path } from '@/lib/navigation';
import { tied } from '@/utils/tied';

/** What is on the card. The pills on a photo are dark in both modes, and on a pattern they are the quiet glass of the other buttons. Only the symbol has the color of the time. */
function useTones(category: MealCategory, isPhoto: boolean) {
  const c = useColors();
  const { onTile } = useMealColors()[category];
  return isPhoto ? { pill: photoPill, onPill: onPhoto, icon: mealOnPhoto[category] } : { onPill: c.onSurface, icon: onTile };
}

function TimePill({ category, isPhoto }: { category: MealCategory; isPhoto: boolean }) {
  const { t } = useTranslation('meals');
  const Icon = mealIcons[category];
  const { pill, onPill, icon } = useTones(category, isPhoto);
  return (
    <Glass tint={pill} style={s.time}>
      <Icon size={16} color={icon} strokeWidth={2.2} />
      <Text variant="section" maxFontSizeMultiplier={1.5} style={{ color: onPill }}>{t(`categories.${category}`)}</Text>
    </Glass>
  );
}

type Props = {
  name: string;
  category: MealCategory;
  /** Without one it is only a name. */
  recipe?: RecipeDTO;
  /** The screen that the card grows into, in place of `onPress`. */
  to?: Path;
  onPress?: () => void;
  onLongPress?: () => void;
  /** Of the dots. */
  onMore: () => void;
  raised?: RaisedCard;
};

/** A card above the dimmed Menu, with its options next to it. Touching it closes them. */
type RaisedCard = {
  /** The dots are an X. */
  isOpen: boolean;
  /** It takes over from a card whose dots are still under the finger, so its own begin as large. */
  isHeld?: boolean;
};

/** How a card rises above the Menu, together with its dots and options. */
export const RAISING = { duration: 280, easing: out };
/** As large as the glass of the dots under the finger. */
const HELD = 1.32;

/** A planned dish. The dots are a part of the card, but not inside its button. */
export function DishCard({ name, category, recipe, to, onPress, onLongPress, onMore, raised }: Props) {
  const { t } = useTranslation('meals');
  const c = useColors();
  return (
    <DishPaper
      time={category}
      recipe={recipe}
      to={to}
      accessibilityLabel={raised ? t('close_options', { name }) : `${t(`categories.${category}`)}, ${name}`}
      onPress={onPress}
      onLongPress={onLongPress}
      top={(isPhoto) => <TimePill category={category} isPhoto={isPhoto} />}
      words={(isPhoto) => <Text variant="dish" numberOfLines={2} style={{ color: isPhoto ? onPhoto : c.onSurface }}>{tied(name)}</Text>}
      beside={(isPhoto) => <Dots name={name} category={category} isPhoto={isPhoto} {...raised} onPress={onMore} />}
    />
  );
}

type DotsProps = Pick<Props, 'name' | 'category'> & Partial<RaisedCard> & { isPhoto: boolean; onPress: () => void };

function Dots({ name, category, isPhoto, isOpen, isHeld, onPress }: DotsProps) {
  const { t } = useTranslation('meals');
  const c = useColors();
  const { pill, onPill } = useTones(category, isPhoto);
  const Icon = isOpen ? X : Ellipsis;
  const size = useSharedValue(isHeld ? HELD : 1);
  useEffect(() => size.set(withTiming(1, RAISING)), [size]);
  const settled = useAnimatedStyle(() => ({ transform: [{ scale: size.get() }] }));
  return (
    <View style={s.more}>
      {/* The touched glass goes back to its size. Not the new glass itself, because iOS draws it in a wrong color when it is scaled as soon as it appears. */}
      {isHeld && <Animated.View style={[s.held, { backgroundColor: pill ?? c.floating }, settled]} />}
      <GlassTouch accessibilityLabel={isOpen ? t('close_options', { name }) : t('options_of', { name })} accessibilityState={{ expanded: !!isOpen }} onPress={onPress} containerStyle={s.moreInside} tint={pill} style={s.dots}>
        <Icon size={20} color={onPill} strokeWidth={2.4} />
      </GlassTouch>
    </View>
  );
}

/** The place of a dish that a day does not have yet, in the color of its time. */
export function FreeTime({ category, onPress }: { category: MealCategory; onPress: () => void }) {
  const { t } = useTranslation('meals');
  const c = useColors();
  const { tile, onTile } = useMealColors()[category];
  const { width } = useWindowDimensions();
  const [size, setSize] = useState({ width: width - 2 * MARGIN, height: FREE });
  const card = mixed(tile, c.page, free.card);
  const Icon = mealIcons[category];
  return (
    <Touch onPress={onPress} accessibilityLabel={t(`add_for.${category}`)} onLayout={({ nativeEvent: { layout } }) => setSize((size) => (size.width === layout.width && size.height === layout.height ? size : { width: layout.width, height: layout.height }))} style={[s.free, { backgroundColor: card }]}>
      <Pattern category={category} opacity={free.pattern} />
      {/* The name is on nothing else. */}
      <View style={[StyleSheet.absoluteFill, { experimental_backgroundImage: `linear-gradient(to right, ${card} 38%, ${card}00 64%)` }]} />
      {/* A border has much shorter dashes, and other ones on every system. */}
      <Svg style={StyleSheet.absoluteFill}>
        <Rect x={DASH / 2} y={DASH / 2} width={size.width - DASH} height={size.height - DASH} rx={CARD_RADIUS - DASH / 2} fill="none" stroke={onTile} strokeOpacity={free.line} strokeWidth={DASH} strokeLinecap="round" strokeDasharray="5 7" />
      </Svg>
      <Icon size={24} color={onTile} strokeWidth={2.2} />
      <Text variant="title2" numberOfLines={1} style={{ flex: 1 }}>{t(`categories.${category}`)}</Text>
      <Glass isAlive style={s.plus}><Plus size={20} color={c.onSurface} strokeWidth={2.4} /></Glass>
    </Touch>
  );
}

/** As high as a free time, which most days have first. */
export function WaitingDish() {
  const { t } = useTranslation();
  const card = useCard();
  return <View accessible accessibilityRole="progressbar" accessibilityLabel={t('loading')} style={[s.waiting, card]} />;
}

/** The line around a free time. */
const DASH = 1.6;
const FREE = 84;
const s = StyleSheet.create({
  // With the circle in the middle of it, as high as the time and as far from the edge.
  more: { position: 'absolute', top: 6, right: 6 },
  moreInside: { width: 52, height: 52, alignItems: 'center', justifyContent: 'center' },
  held: { position: 'absolute', top: 10, left: 10, width: PILL, height: PILL, borderRadius: PILL / 2 },
  dots: { width: PILL, height: PILL, borderRadius: PILL / 2, alignItems: 'center', justifyContent: 'center' },
  time: { alignSelf: 'flex-start', flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: PILL, paddingHorizontal: 12, borderRadius: PILL / 2 },
  free: { minHeight: FREE, borderRadius: CARD_RADIUS, borderCurve: 'continuous', overflow: 'hidden', flexDirection: 'row', alignItems: 'center', gap: 12, paddingLeft: 18, paddingRight: 16 },
  plus: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  waiting: { height: FREE, borderWidth: 1, borderRadius: CARD_RADIUS, borderCurve: 'continuous' },
});
