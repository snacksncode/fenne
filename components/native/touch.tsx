import { useState } from 'react';
import { Pressable, type PressableProps, type StyleProp, type ViewStyle } from 'react-native';
import Animated, { useReducedMotion } from 'react-native-reanimated';
import { press, PRESS_SLIP, PRESSED_SCALE } from '@/constants/motion';

type Props = Omit<PressableProps, 'style' | 'onPressIn' | 'onPressOut'> & {
  style?: StyleProp<ViewStyle>;
  containerStyle?: StyleProp<ViewStyle>;
};

export function Touch({ style, containerStyle, children, ...props }: Props) {
  const [isPressed, setIsPressed] = useState(false);
  const isStill = useReducedMotion();
  return (
    <Pressable
      accessibilityRole="button"
      pressRetentionOffset={PRESS_SLIP}
      {...props}
      onPressIn={() => setIsPressed(true)}
      onPressOut={() => setIsPressed(false)}
      style={containerStyle}
    >
      {(state) => (
        <Animated.View
          style={[
            style,
            press,
            { transform: [{ scale: isPressed && !isStill ? PRESSED_SCALE : 1 }] },
            isPressed && isStill && { opacity: 0.7 },
          ]}
        >
          {typeof children === 'function' ? children(state) : children}
        </Animated.View>
      )}
    </Pressable>
  );
}
