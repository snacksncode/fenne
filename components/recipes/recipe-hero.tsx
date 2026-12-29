import { useIsFocused } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { type ReactNode, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { type SharedValue, useAnimatedReaction, useAnimatedStyle, useReducedMotion } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { scheduleOnRN } from 'react-native-worklets';
import { RecipePhoto, useLost } from '@/components/ui/recipe-photo';
import { DishPhoto, type Pictured } from '@/components/ui/dish-photo';
import { TopBand, TopStop } from '@/components/ui/veil';
import { photoTopShade } from '@/constants/colors';
import { MARGIN } from '@/constants/design';

/** What is seen of the photo above the page. Without one it is much less, counted from under the status bar. */
const PHOTO_HEIGHT = 252;
const PATTERN_HEIGHT = 118;
/** Of the page that lies on the end of the photo. */
const CORNER = 32;

type Props = {
  recipe: Pictured;
  /** A picture on the phone, in the place of the saved one. */
  local?: string | null;
  scrolled: SharedValue<number>;
};

/** The sizes of the top of a recipe and what is on it now. The view of a recipe and its form share them, so nothing moves between the two. */
export function useRecipeHero({ recipe, local, scrolled }: Props) {
  const { top } = useSafeAreaInsets();
  const [lost, lose] = useLost<string>();
  const [isAtPhoto, setIsAtPhoto] = useState(true);
  const photo = local ?? (recipe.photo_id === null ? null : `${recipe.photo_id}`);
  const hasPhoto = photo !== null && !lost.includes(photo);
  /** From the top of the screen to the page. */
  const seen = hasPhoto ? PHOTO_HEIGHT : top + PATTERN_HEIGHT;
  useAnimatedReaction(
    () => scrolled.get() < seen - top * 0.6,
    (isAt, wasAt) => {
      if (isAt !== wasAt) scheduleOnRN(setIsAtPhoto, isAt);
    }
  );
  return {
    recipe, local, scrolled, top, seen, hasPhoto,
    barHeight: top + 56,
    /** The clock lies on a photo. */
    isOnPhoto: hasPhoto && isAtPhoto,
    onLost: () => {
      if (photo !== null) lose(photo);
    },
  };
}

type HeroProps = {
  hero: ReturnType<typeof useRecipeHero>;
  /** The buttons at the top. */
  bar: ReactNode;
  /** The scroll with the page, which begins at `seen`. */
  children: ReactNode;
};

/** The photo of a recipe or the pattern of its card, the page that scrolls over it, and the bar into which the page goes. */
export function RecipeHero({ hero, bar, children }: HeroProps) {
  const { recipe, local, scrolled, top, seen, barHeight, hasPhoto, isOnPhoto, onLost } = hero;
  const isFocused = useIsFocused();
  const isStill = useReducedMotion();
  const height = seen + CORNER;
  const pageAtBar = seen - barHeight;
  const photoStyle = useAnimatedStyle(() => {
    const y = scrolled.get();
    if (y > 0) return { transform: [{ translateY: isStill ? -y : -y * 0.4 }, { scale: 1 }] };
    return { transform: [{ translateY: -y / 2 }, { scale: 1 - y / height }] };
  });
  return (
    <>
      {isOnPhoto && isFocused && <StatusBar style="light" />}
      <Animated.View style={[s.top, { height }, photoStyle]}>
        {hasPhoto ? (
          <RecipePhoto recipe={recipe} local={local} size="full" onLost={onLost} style={{ flex: 1 }} />
        ) : (
          <DishPhoto isLarge recipe={{ ...recipe, photo_id: null }} signSize={64} style={{ flex: 1, paddingTop: top, paddingBottom: CORNER }} />
        )}
        {/* The clock and the buttons are readable also on a white plate. */}
        {hasPhoto && <View style={[s.top, s.photoShade, { height: barHeight + 20 }]} />}
      </Animated.View>
      {children}
      <TopBand height={barHeight} scrolled={scrolled} begin={height} />
      <TopStop height={barHeight} scrolled={scrolled} from={pageAtBar} />
      <View pointerEvents="box-none" style={[s.top, s.bar, { paddingTop: top + 4 }]}>{bar}</View>
    </>
  );
}

/** The corners of the page. */
export const pageCorners = { borderTopLeftRadius: CORNER, borderTopRightRadius: CORNER, borderCurve: 'continuous' } as const;

const s = StyleSheet.create({
  top: { position: 'absolute', top: 0, left: 0, right: 0 },
  photoShade: { experimental_backgroundImage: photoTopShade },
  bar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12, paddingHorizontal: MARGIN },
});
