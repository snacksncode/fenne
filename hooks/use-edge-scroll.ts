import { type AnimatedRef, scrollTo, type SharedValue, useFrameCallback } from 'react-native-reanimated';
import type Animated from 'react-native-reanimated';

type Props = {
  list: AnimatedRef<Animated.ScrollView>;
  offset: SharedValue<number>;
  /** Where the finger is on the screen, while it holds something. */
  finger: SharedValue<number | null>;
  /** Above `top` the list goes up and below `bottom` it goes down, the faster the further the finger is. */
  top: number;
  bottom: number;
  /** How many points past the edge make one point of a frame. */
  slowness: number;
  /** Further than this it does not get faster. */
  most?: number;
  /** The last offset of the list. */
  end: number;
  /** A worklet that moves what is held together with the list. */
  onScroll: (offset: number) => void;
};

/** Milliseconds, with 60 frames in a second. */
const FRAME = 1000 / 60;

/** Scrolls a list while something is held near its edge. It costs nothing until `start`, for the moment it is grabbed, and after `stop`. */
export function useEdgeScroll({ list, offset, finger, top, bottom, slowness, most = Infinity, end, onScroll }: Props) {
  const frames = useFrameCallback(({ timeSincePreviousFrame }) => {
    const at = finger.get();
    if (at === null) return;
    const past = at < top ? Math.max(at - top, -most) : at > bottom ? Math.min(at - bottom, most) : 0;
    // As fast on a screen with 120 frames in a second, and without a leap after a late one.
    const frame = Math.min((timeSincePreviousFrame ?? FRAME) / FRAME, 2);
    const next = Math.max(0, Math.min(offset.get() + (past / slowness) * frame, end));
    if (past === 0 || next === offset.get()) return;
    scrollTo(list, 0, next, false);
    onScroll(next);
  }, false);
  return { start: () => frames.setActive(true), stop: () => frames.setActive(false) };
}
