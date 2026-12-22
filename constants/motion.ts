import { Easing } from 'react-native-reanimated';

// Reanimated skips these animations by itself when the phone asks for reduced motion.
/** Something that lands: a check, a bar, a button let go. */
export const spring = { duration: 450, dampingRatio: 0.7 };
/** Checking something off. */
export const check = { duration: 180, easing: Easing.bezier(0.2, 0.8, 0.2, 1) };
/** Something that only fades or slides. */
export const ease = { duration: 200, easing: Easing.bezier(0.2, 0.8, 0.2, 1) };
/** Anything under a finger, as the style of an `Animated.View`. */
export const PRESSED_SCALE = 0.97;
export const press = {
  transitionProperty: 'transform',
  transitionDuration: 100,
  transitionTimingFunction: 'ease-out',
} as const;
