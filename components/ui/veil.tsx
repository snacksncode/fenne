import { GlassView } from 'expo-glass-effect';
import { StyleSheet, View } from 'react-native';
import Animated, { Extrapolation, interpolate, type SharedValue, useAnimatedStyle, useDerivedValue } from 'react-native-reanimated';
import { covers } from '@/constants/colors';
import { useGlass } from '@/hooks/use-glass';
import { useColors } from '@/hooks/use-styles';

// Only the top has a bar. At the bottom the content goes behind the glass up to the edge of the screen, or the glass would have nothing to show.

/** So far the content goes under the header before the shade is full. */
const FULL = 28;
/** For what appears once the content goes under the header. */
const useShade = (scrolled?: SharedValue<number>) =>
  useAnimatedStyle(() => ({ opacity: scrolled ? interpolate(scrolled.get(), [0, FULL], [0, 1], Extrapolation.CLAMP) : 1 }));

/**
 * The bar at the top, as the system's own: the content is blurred behind it, and a thin line ends it once something is
 * there. It is always the same glass, because iOS draws glass with an opacity below 1 in another color. `begin` is where
 * its page begins, when that comes up over a photo. Without `height` it is as high as what it is in, and without
 * `scrolled` it always has its line.
 */
export function TopBand({ height, scrolled, begin }: { height?: number; scrolled?: SharedValue<number>; begin?: number }) {
  const c = useColors();
  const isGlass = useGlass();
  const line = useShade(scrolled);
  const down = useDerivedValue(() => (begin && height && scrolled ? Math.min(height, Math.max(0, begin - scrolled.get())) : 0));
  const window = useAnimatedStyle(() => ({ transform: [{ translateY: down.get() }] }));
  const still = useAnimatedStyle(() => ({ transform: [{ translateY: -down.get() }] }));
  return (
    <View pointerEvents="none" style={[s.stop, s.clip, height ? { height } : s.whole]}>
      <Animated.View style={[StyleSheet.absoluteFill, s.clip, window]}>
        <Animated.View style={[StyleSheet.absoluteFill, still]}>
          {isGlass ? <GlassView glassEffectStyle="regular" tintColor={`${c.bar}${covers.bar}`} style={s.glass} /> : <View style={[StyleSheet.absoluteFill, { backgroundColor: c.page }]} />}
          <Animated.View style={[s.line, { backgroundColor: c.cardOutline }, line]} />
        </Animated.View>
      </Animated.View>
    </View>
  );
}

/** Goes with it: what lies between the title and the buttons cannot be touched, because a finger there meant them. `from` is the scroll at which the content gets there. */
export function TopStop({ height, scrolled, from = FULL }: { height: number; scrolled: SharedValue<number>; from?: number }) {
  const place = useAnimatedStyle(() => ({ transform: [{ translateY: scrolled.get() > from ? 0 : -2 * height }] }));
  return <Animated.View style={[s.stop, { height }, place]} />;
}

const s = StyleSheet.create({
  stop: { position: 'absolute', top: 0, left: 0, right: 0 },
  clip: { overflow: 'hidden' },
  // The bright edge of the glass is outside of what is seen.
  glass: { position: 'absolute', top: -60, left: -60, right: -60, bottom: -60 },
  line: { position: 'absolute', left: 0, right: 0, bottom: 0, height: StyleSheet.hairlineWidth },
  whole: { bottom: 0 },
});
