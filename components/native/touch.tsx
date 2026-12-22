import { useState } from 'react';
import {
  Pressable,
  type GestureResponderEvent,
  type PressableProps,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import Animated, { useReducedMotion } from 'react-native-reanimated';
import { press, PRESSED_SCALE } from '@/constants/motion';

type Props = Omit<PressableProps, 'style' | 'onPressIn'> & {
  /** Of what gets smaller under the finger. */
  style?: StyleProp<ViewStyle>;
  /** Of what takes its place among others. */
  containerStyle?: StyleProp<ViewStyle>;
  onPress?: (event: GestureResponderEvent) => void;
};

/** A button that gives way under the finger. */
export function Touch({ style, containerStyle, children, onPressOut, ...props }: Props) {
  const [isPressed, setIsPressed] = useState(false);
  const isStill = useReducedMotion();
  return (
    <Pressable
      accessibilityRole="button"
      pressRetentionOffset={16}
      {...props}
      onPressIn={() => setIsPressed(true)}
      onPressOut={(event) => {
        setIsPressed(false);
        onPressOut?.(event);
      }}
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
