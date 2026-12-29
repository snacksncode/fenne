import { useEffect } from 'react';
import type { StyleProp, ViewStyle } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSpring, withTiming } from 'react-native-reanimated';
import { check, spring } from '@/constants/motion';

/** The side that goes first, and the one that comes after it. */
const [first, last] = [{ ...spring, duration: 280 }, { ...spring, duration: 400 }];

/** What lies under the chosen one of a few in a bar. It moves to the next one like a drop, a bit longer on the way. `from` and `to` are parts of the bar. */
export function Bubble({ from, to, color, style }: { from: number; to: number; color: string; style?: StyleProp<ViewStyle> }) {
  const left = useSharedValue(from);
  const right = useSharedValue(to);
  useEffect(() => {
    const isToRight = from > left.get();
    left.set(withSpring(from, isToRight ? last : first));
    right.set(withSpring(to, isToRight ? first : last));
  }, [from, to, left, right]);
  // It lies outside of the layout and has nothing inside, so only it is measured again.
  const place = useAnimatedStyle(() => ({ left: `${left.get() * 100}%`, right: `${(1 - right.get()) * 100}%` }));
  const paint = useAnimatedStyle(() => ({ backgroundColor: withTiming(color, check) }));
  return <Animated.View pointerEvents="none" style={[{ position: 'absolute', top: 0, bottom: 0 }, style, place, paint]} />;
}
