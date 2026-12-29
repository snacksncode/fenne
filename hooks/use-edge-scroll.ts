import { type AnimatedRef, scrollTo, type SharedValue, useFrameCallback } from 'react-native-reanimated';
import type Animated from 'react-native-reanimated';

type Props = {
  list: AnimatedRef<Animated.ScrollView>;
  offset: SharedValue<number>;
  finger: SharedValue<number | null>;
  top: number;
  bottom: number;
  slowness: number;
  most?: number;
  end: number;
  onScroll: (offset: number) => void;
};

const FRAME = 1000 / 60;

export function useEdgeScroll({ list, offset, finger, top, bottom, slowness, most = Infinity, end, onScroll }: Props) {
  const frames = useFrameCallback(({ timeSincePreviousFrame }) => {
    const at = finger.get();
    if (at === null) return;
    const past = at < top ? Math.max(at - top, -most) : at > bottom ? Math.min(at - bottom, most) : 0;
    const frame = Math.min((timeSincePreviousFrame ?? FRAME) / FRAME, 2);
    const next = Math.max(0, Math.min(offset.get() + (past / slowness) * frame, end));
    if (past === 0 || next === offset.get()) return;
    scrollTo(list, 0, next, false);
    onScroll(next);
  }, false);
  return { start: () => frames.setActive(true), stop: () => frames.setActive(false) };
}
