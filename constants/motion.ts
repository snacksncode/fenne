import { cubicBezier, Easing, type ExitAnimationsValues, FadeIn, Keyframe, LinearTransition, withSpring, withTiming } from 'react-native-reanimated';

// Reanimated skips these animations by itself when the phone asks for reduced motion. A CSS transition does not.

const [x1, y1, x2, y2] = [0.23, 1, 0.32, 1] as const;
/** Everything without a finger on it starts fast and ends softly, never the other way. */
export const out = Easing.bezier(x1, y1, x2, y2);
/** The same curve for `transitionTimingFunction`. */
export const outCss = cubicBezier(x1, y1, x2, y2);

/** Whatever changes its place, also after a finger has let it go. As in the system, it never goes past its place and back. */
export const spring = { duration: 350, dampingRatio: 1 };

/** Checking something off, and any other small change in its own place. */
export const check = { duration: 180, easing: out };
/** What leaves is no longer read, so it is faster. */
const leave = { duration: 140, easing: out };
/** The only one that goes a bit too far: the fox, and the circle after a refresh. */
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

/** What comes fades in, and what goes fades out. That is all: its size and its place do not change. */
export const appear = FadeIn.duration(check.duration).easing(out);
/** Nobody has to wait for what is far from the screen, such as the rest of a list that has just become short. */
export const vanish = ({ currentGlobalOriginY: y, currentHeight, windowHeight }: ExitAnimationsValues) => {
  'worklet';
  const isSeen = y < windowHeight && y + currentHeight > 0;
  return { initialValues: { opacity: 1 }, animations: { opacity: withTiming(0, isSeen ? leave : { duration: 0 }) } };
};
/** Everything around it, when something has come or gone. */
export const moving = LinearTransition.springify(spring.duration).dampingRatio(spring.dampingRatio);

/** The next question in the same place, from the right, or from the left on the way back. */
export const slidesIn = (side: 1 | -1) => () => {
  'worklet';
  return { initialValues: { opacity: 0, transform: [{ translateX: side * 32 }] }, animations: { opacity: withTiming(1, check), transform: [{ translateX: withSpring(0, spring) }] } };
};
/** A menu also gets a bit larger, out of the corner of what has opened it, and back. Nothing else changes its size. */
export const MENU_SCALE = 0.92;
const [small, full] = [{ opacity: 0, transform: [{ scale: MENU_SCALE }] }, { opacity: 1, transform: [{ scale: 1 }] }];
export const grow = new Keyframe({ 0: small, 100: { ...full, easing: out } }).duration(220);
export const shrink = new Keyframe({ 0: full, 100: { ...small, easing: out } }).duration(leave.duration);
/** Of glass that floats at the bottom: from behind what stands there, and back. */
const HIDDEN = 130;
export const rise = () => {
  'worklet';
  return { initialValues: { transform: [{ translateY: HIDDEN }] }, animations: { transform: [{ translateY: withSpring(0, spring) }] } };
};
export const sink = () => {
  'worklet';
  return { initialValues: { transform: [{ translateY: 0 }] }, animations: { transform: [{ translateY: withTiming(HIDDEN, { ...leave, duration: 180 }) }] } };
};
