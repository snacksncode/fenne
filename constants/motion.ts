import { Easing } from 'react-native-reanimated';

// Reanimated skips these animations by itself when the phone asks for reduced motion.
/** Checking something off. */
export const check = { duration: 180, easing: Easing.bezier(0.2, 0.8, 0.2, 1) };
/** Anything under a finger, as the style of an `Animated.View`. */
export const PRESSED_SCALE = 0.97;
export const press = {
  transitionProperty: 'transform',
  transitionDuration: 100,
  transitionTimingFunction: 'ease-out',
} as const;
