import { GlassView } from 'expo-glass-effect';
import { StyleSheet, View } from 'react-native';
import Animated, { Extrapolation, interpolate, type SharedValue, useAnimatedStyle, useDerivedValue } from 'react-native-reanimated';
import { covers } from '@/constants/colors';
import { useGlass } from '@/hooks/use-glass';
import { useColors } from '@/hooks/use-styles';

const FULL = 28;
const useShade = (scrolled?: SharedValue<number>) =>
  useAnimatedStyle(() => ({ opacity: scrolled ? interpolate(scrolled.get(), [0, FULL], [0, 1], Extrapolation.CLAMP) : 1 }));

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

export function TopStop({ height, scrolled, from = FULL }: { height: number; scrolled: SharedValue<number>; from?: number }) {
  const place = useAnimatedStyle(() => ({ transform: [{ translateY: scrolled.get() > from ? 0 : -2 * height }] }));
  return <Animated.View style={[s.stop, { height }, place]} />;
}

const s = StyleSheet.create({
  stop: { position: 'absolute', top: 0, left: 0, right: 0 },
  clip: { overflow: 'hidden' },
  glass: { position: 'absolute', top: -60, left: -60, right: -60, bottom: -60 },
  line: { position: 'absolute', left: 0, right: 0, bottom: 0, height: StyleSheet.hairlineWidth },
  whole: { bottom: 0 },
});
