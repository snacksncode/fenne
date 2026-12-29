import { cubicBezier, Easing, FadeIn, FadeOut, Keyframe, LinearTransition, withSpring, withTiming } from 'react-native-reanimated';

// Reanimated skips these animations by itself when the phone asks for reduced motion. A CSS transition does not.

const [x1, y1, x2, y2] = [0.23, 1, 0.32, 1] as const;
/** Everything without a finger on it starts fast and ends softly, never the other way. */
export const out = Easing.bezier(x1, y1, x2, y2);
/** The same curve for `transitionTimingFunction`. */
export const outCss = cubicBezier(x1, y1, x2, y2);

/** What moves on the screen, as the system does it. It does not go past its place, because nobody has thrown it. */
export const spring = { duration: 350, dampingRatio: 1 };
/** What was let go by a finger. It goes a bit too far and comes back. */
export const thrown = { duration: 400, dampingRatio: 0.8 };

/** Checking something off, and any other small change in its own place. */
export const check = { duration: 180, easing: out };
/** What leaves is no longer read, so it is faster. */
const leave = { duration: 140, easing: out };
/** Something good that has just appeared. */
export const pop = { damping: 13, stiffness: 240, mass: 0.8 };

/** Anything under a finger, as the style of an `Animated.View`. */
export const PRESSED_SCALE = 0.97;
export const press = {
  transitionProperty: 'transform',
  transitionDuration: 120,
  transitionTimingFunction: outCss,
} as const;
/** How far a finger may slip off a button that it still presses. */
export const PRESS_SLIP = 16;

/** Of a page, a section or a word. */
export const appear = FadeIn.duration(check.duration).easing(out);
export const vanish = FadeOut.duration(leave.duration).easing(out);
/** Everything around it, when something has come or gone. */
export const moving = LinearTransition.springify(spring.duration).dampingRatio(spring.dampingRatio);

/** Nothing comes out of a point, so a small thing starts at almost its size. */
const SMALL = 0.9;
/** Of a small thing: a symbol, a sign, a picture. */
export const comes = () => {
  'worklet';
  return { initialValues: { opacity: 0, transform: [{ scale: SMALL }] }, animations: { opacity: withTiming(1, check), transform: [{ scale: withSpring(1, spring) }] } };
};
/** The next question in the same place, from the right, or from the left on the way back. */
export const slidesIn = (side: 1 | -1) => () => {
  'worklet';
  return { initialValues: { opacity: 0, transform: [{ translateX: side * 32 }] }, animations: { opacity: withTiming(1, check), transform: [{ translateX: withSpring(0, spring) }] } };
};
/** Of glass, and of what has glass inside. Glass that starts transparent stays without its background. */
export const comesGlass = () => {
  'worklet';
  return { initialValues: { transform: [{ scale: SMALL }] }, animations: { transform: [{ scale: withSpring(1, spring) }] } };
};
export const goes = () => {
  'worklet';
  return { initialValues: { opacity: 1, transform: [{ scale: 1 }] }, animations: { opacity: withTiming(0, leave), transform: [{ scale: withTiming(SMALL, leave) }] } };
};
/** Of small glass: a pill, a round button. It cannot fade, because iOS draws glass that is partly transparent in a much stronger color, so it grows and shrinks like a bubble. */
export const bubblesUp = () => {
  'worklet';
  return { initialValues: { transform: [{ scale: 0.4 }] }, animations: { transform: [{ scale: withSpring(1, spring) }] } };
};
export const bubblesAway = () => {
  'worklet';
  return { initialValues: { transform: [{ scale: 1 }] }, animations: { transform: [{ scale: withTiming(0, leave) }] } };
};
/** Of a glass menu, out of its corner and back. Only its size changes, for the same reason. */
export const grow = new Keyframe({ 0: { transform: [{ scale: 0 }] }, 100: { transform: [{ scale: 1 }], easing: out } }).duration(260);
export const shrink = new Keyframe({ 0: { transform: [{ scale: 1 }] }, 100: { transform: [{ scale: 0 }], easing: out } }).duration(check.duration);
/** Of glass that floats at the bottom: from behind what stands there, and back. */
const HIDDEN = 130;
export const rise = () => {
  'worklet';
  return { initialValues: { transform: [{ translateY: HIDDEN }] }, animations: { transform: [{ translateY: withSpring(0, thrown) }] } };
};
export const sink = () => {
  'worklet';
  return { initialValues: { transform: [{ translateY: 0 }] }, animations: { transform: [{ translateY: withTiming(HIDDEN, { ...leave, duration: 180 }) }] } };
};
