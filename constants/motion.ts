import { cubicBezier, Easing, type ExitAnimationsValues, FadeIn, Keyframe, LinearTransition, ReduceMotion, withSequence, withSpring, withTiming } from 'react-native-reanimated';

const [x1, y1, x2, y2] = [0.23, 1, 0.32, 1] as const;
export const out = Easing.bezier(x1, y1, x2, y2);
export const outCss = cubicBezier(x1, y1, x2, y2);

export const spring = { duration: 350, dampingRatio: 1 };

export const check = { duration: 180, easing: out };
const leave = { duration: 140, easing: out };
export const pop = { damping: 13, stiffness: 240, mass: 0.8 };
export const FOX_WAITS = 250;

export const lift = { duration: 160 };
export const raise = { duration: 280, easing: out };
export const lower = { duration: 220, easing: out };
export const unroll = { duration: 240, easing: out };
export const unfoldMonth = { damping: 30, stiffness: 300, mass: 1 };
export const throwAway = { duration: 200, easing: out };
export const armSwipe = { duration: 260, dampingRatio: 0.8 };
export const fillRing = { duration: 400, easing: out };
export const breathe = { duration: 900 };
export const shakeHead = () => withSequence(withTiming(-9, { duration: 50 }), withTiming(8, { duration: 80 }), withTiming(-5, { duration: 70 }), withTiming(0, { duration: 60 }));

export const refreshRing = { duration: 250, dampingRatio: 1 };
export const refreshTurn = { duration: 850, easing: Easing.linear, reduceMotion: ReduceMotion.Never };
export const refreshTick = { duration: 300, easing: out };
export const REFRESH_CIRCLE_WAITS = 30;
export const REFRESH_TICK_WAITS = 200;

export const glassGives = { transitionProperty: 'transform', transitionDuration: 220, transitionTimingFunction: 'ease-out' } as const;
export const glassEdgeReturns = { transitionDuration: 160, transitionDelay: 420 };
export const glassEdgeGoes = { transitionDuration: 0, transitionDelay: 0 };

export const PRESSED_SCALE = 0.97;
export const press = {
  transitionProperty: 'transform',
  transitionDuration: 120,
  transitionTimingFunction: outCss,
} as const;
export const PRESS_SLIP = 16;

export const appear = FadeIn.duration(check.duration).easing(out);
export const appearAfter = (wait: number) => FadeIn.delay(wait).duration(check.duration).easing(out);
export const vanish = ({ currentGlobalOriginY: y, currentHeight, windowHeight }: ExitAnimationsValues) => {
  'worklet';
  const isSeen = y < windowHeight && y + currentHeight > 0;
  return { initialValues: { opacity: 1 }, animations: { opacity: withTiming(0, isSeen ? leave : { duration: 0 }) } };
};
export const moving = LinearTransition.springify(spring.duration).dampingRatio(spring.dampingRatio);

export const slidesIn = (side: 1 | -1) => () => {
  'worklet';
  return { initialValues: { opacity: 0, transform: [{ translateX: side * 32 }] }, animations: { opacity: withTiming(1, check), transform: [{ translateX: withSpring(0, spring) }] } };
};
export const MENU_SCALE = 0.92;
const [small, full] = [{ opacity: 0, transform: [{ scale: MENU_SCALE }] }, { opacity: 1, transform: [{ scale: 1 }] }];
export const grow = new Keyframe({ 0: small, 100: { ...full, easing: out } }).duration(220);
export const shrink = new Keyframe({ 0: full, 100: { ...small, easing: out } }).duration(leave.duration);
const HIDDEN = 130;
export const rise = () => {
  'worklet';
  return { initialValues: { transform: [{ translateY: HIDDEN }] }, animations: { transform: [{ translateY: withSpring(0, spring) }] } };
};
export const sink = () => {
  'worklet';
  return { initialValues: { transform: [{ translateY: 0 }] }, animations: { transform: [{ translateY: withTiming(HIDDEN, { ...leave, duration: 180 }) }] } };
};

const ABOVE = 200;
export const MESSAGE_LEAVES = 180;
export const drop = () => {
  'worklet';
  return { initialValues: { transform: [{ translateY: -ABOVE }] }, animations: { transform: [{ translateY: withSpring(0, spring) }] } };
};
export const flyUp = () => {
  'worklet';
  return { initialValues: { transform: [{ translateY: 0 }] }, animations: { transform: [{ translateY: withTiming(-ABOVE, { duration: MESSAGE_LEAVES }) }] } };
};
