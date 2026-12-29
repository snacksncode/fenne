import { Link } from 'expo-router';
import { type ReactNode, useState } from 'react';
import { Pressable, type PressableProps, StyleSheet, View } from 'react-native';
import Animated, { useReducedMotion } from 'react-native-reanimated';
import { SignPattern, useSignPaper } from '@/components/ui/dish-signs';
import { Pattern } from '@/components/ui/pattern';
import { RecipePhoto, useHasPhoto } from '@/components/ui/recipe-photo';
import { PATTERN_SHADE, patternShade, PHOTO_SHADE, photoShade } from '@/constants/colors';
import { CARD_RADIUS } from '@/constants/design';
import { press, PRESS_SLIP, PRESSED_SCALE } from '@/constants/motion';
import type { MealCategory, RecipeDTO } from '@/data/recipes';
import { useColors, useMealColors } from '@/hooks/use-styles';
import { signsOf } from '@/lib/dish-signs';
import { linkTo, type Path } from '@/lib/navigation';

/** `none` is for a recipe without a time of the day. */
export type DishTime = MealCategory | 'none';

type WholeProps = Omit<PressableProps, 'style' | 'children'> & { color: string; isSmall?: boolean; radius?: number; beside?: ReactNode; children: ReactNode };

/** What lies beside the button gives way under the finger with it, and goes with it into the recipe and back. The touch comes from the `Link` around it. */
export function Whole({ color, isSmall, radius = CARD_RADIUS, beside, children, ...touch }: WholeProps) {
  const [isPressed, setIsPressed] = useState(false);
  const isStill = useReducedMotion();
  return (
    <View style={[s.round, { borderRadius: radius }, isSmall && s.fills]}>
      <Animated.View style={[press, isSmall && s.fills, { transform: [{ scale: isPressed && !isStill ? PRESSED_SCALE : 1 }] }]}>
        <Pressable
          role="button"
          delayLongPress={280}
          pressRetentionOffset={PRESS_SLIP}
          {...touch}
          onPressIn={() => setIsPressed(true)}
          onPressOut={() => setIsPressed(false)}
          style={[s.card, isSmall && s.small, { borderRadius: radius, backgroundColor: color }, isPressed && isStill && { opacity: 0.7 }]}
        >
          {children}
        </Pressable>
        {beside}
      </Animated.View>
    </View>
  );
}

type Part = (hasPhoto: boolean) => ReactNode;
type Props = Pick<PressableProps, 'accessibilityLabel' | 'accessibilityState' | 'onPress' | 'onLongPress'> & {
  /** Of a dish whose ingredients say nothing, and without a photo: the whole card has the color of it. */
  time: DishTime;
  recipe?: RecipeDTO;
  /** In a list of recipes: it fills its place, with the words at the bottom of it. */
  isSmall?: boolean;
  /** The screen that the card grows into, in place of `onPress`. */
  to?: Path;
  onOpen?: () => void;
  /** Over the picture. */
  top?: Part;
  /** At the bottom, in the shade of a photo. */
  words: Part;
  /** Another button, which a screen reader could not reach inside the card. */
  beside?: Part;
};

/** The card of a dish, in the Menu and among the recipes: its photo, or a quiet pattern of its main ingredients. */
export function DishPaper({ time, recipe, isSmall, to, onOpen, top, words, beside, ...touch }: Props) {
  const c = useColors();
  const meals = useMealColors();
  const { hasPhoto, onLost } = useHasPhoto(recipe);
  const paperOf = useSignPaper();
  const signs = recipe && !hasPhoto ? signsOf(recipe) : [];
  const ofSign = recipe && signs[0] && paperOf(signs[0], recipe.name);
  const tile = ofSign?.paper;
  const ofTime = time === 'none' ? { card: c.card, outline: c.cardOutline } : meals[time];
  const paper = (
    <Whole color={tile ?? ofTime.card} isSmall={isSmall} beside={beside?.(hasPhoto)} {...touch}>
      {recipe && hasPhoto ? <RecipePhoto recipe={recipe} size={isSmall ? 'card' : 'full'} onLost={onLost} style={StyleSheet.absoluteFill} /> : tile ? <SignPattern isWide={!isSmall} signs={signs} /> : time !== 'none' && <Pattern category={time} />}
      <View>
        {hasPhoto ? <View style={[s.shade, { top: -PHOTO_SHADE }]} /> : tile && <View style={[s.shade, { top: -PATTERN_SHADE, experimental_backgroundImage: patternShade(tile) }]} />}
        {words(hasPhoto)}
      </View>
      {/* These two after the words, or their shade would cover them. */}
      {top?.(hasPhoto)}
      <View pointerEvents="none" style={[StyleSheet.absoluteFill, s.edge, { borderColor: hasPhoto ? c.photoOutline : (ofSign?.outline ?? ofTime.outline) }]} />
    </Whole>
  );
  return to ? <Link asChild {...linkTo(to, onOpen)}><Link.AppleZoom>{paper}</Link.AppleZoom></Link> : paper;
}

const s = StyleSheet.create({
  // The corners while it grows into the recipe.
  round: { borderCurve: 'continuous', overflow: 'hidden' },
  // From the bottom, where the words are.
  card: { flexDirection: 'column-reverse', borderCurve: 'continuous', overflow: 'hidden', gap: 32, paddingTop: 16, paddingBottom: 14, paddingHorizontal: 16 },
  small: { flex: 1, gap: 0, paddingTop: 0 },
  fills: { flex: 1 },
  // To the edges of the card, over its paddings.
  shade: { position: 'absolute', bottom: -14, left: -16, right: -16, experimental_backgroundImage: photoShade },
  edge: { borderWidth: 1, borderRadius: CARD_RADIUS, borderCurve: 'continuous' },
});
