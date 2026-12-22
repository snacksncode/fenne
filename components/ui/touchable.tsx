import { Pressable, type PressableProps, type StyleProp, type ViewStyle } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSpring, withTiming } from 'react-native-reanimated';
import { ease, spring } from '@/constants/motion';
import { haptics } from '@/lib/haptics';

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

type Props = Omit<PressableProps, 'onPress' | 'style'> & {
  onPress: () => void;
  haptic?: keyof typeof haptics;
  style?: StyleProp<ViewStyle>;
};

/** A button that gives way under the finger. Every button in the app is made of it. */
export function Touchable({ onPress, haptic = 'tap', style, ...props }: Props) {
  const scale = useSharedValue(1);
  const animatedStyle = useAnimatedStyle(() => ({ transform: [{ scale: scale.get() }] }));
  return (
    <AnimatedPressable
      accessibilityRole="button"
      {...props}
      onPressIn={() => scale.set(withTiming(0.97, ease))}
      onPressOut={() => scale.set(withSpring(1, spring))}
      onPress={() => {
        haptics[haptic]();
        onPress();
      }}
      style={[style, animatedStyle]}
    />
  );
}
