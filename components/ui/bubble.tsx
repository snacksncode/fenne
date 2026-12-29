import { useEffect } from 'react';
import type { StyleProp, ViewStyle } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSpring, withTiming } from 'react-native-reanimated';
import { check, spring } from '@/constants/motion';

export function Bubble({ from, to, color, style }: { from: number; to: number; color: string; style?: StyleProp<ViewStyle> }) {
  const left = useSharedValue(from);
  const right = useSharedValue(to);
  useEffect(() => {
    left.set(withSpring(from, spring));
    right.set(withSpring(to, spring));
  }, [from, to, left, right]);
  const place = useAnimatedStyle(() => ({ left: `${left.get() * 100}%`, right: `${(1 - right.get()) * 100}%` }));
  const paint = useAnimatedStyle(() => ({ backgroundColor: withTiming(color, check) }));
  return <Animated.View pointerEvents="none" style={[{ position: 'absolute', top: 0, bottom: 0 }, style, place, paint]} />;
}
