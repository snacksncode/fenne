import { useEffect, useRef, useState } from 'react';
import { type ScrollViewInstance, useWindowDimensions } from 'react-native';
import { useAnimatedReaction, useAnimatedScrollHandler, useDerivedValue, useReducedMotion, useSharedValue } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

/** No page is being turned to by itself. */
const NOWHERE = -1;

export type TimePages = ReturnType<typeof useTimePages>;

/** Pages side by side, of which `chosen` is in view. A finger turns them, and so does another `chosen`. */
export function useTimePages(count: number, chosen: number, onChoose: (page: number) => void) {
  const { width } = useWindowDimensions();
  const [start] = useState(chosen * width);
  const pager = useRef<ScrollViewInstance>(null);
  const isStill = useReducedMotion();
  /** The page in view. Between two of them it is a part. */
  const at = useSharedValue(chosen);
  const target = useSharedValue(NOWHERE);
  /** How far each page is scrolled down. */
  const downs = useSharedValue<number[]>(Array.from({ length: count }, () => 0));
  /** The same of what is in view, without a jump on the way to the next page. */
  const scrolled = useDerivedValue(() => {
    const all = downs.get();
    const first = Math.min(count - 1, Math.max(0, Math.floor(at.get())));
    const part = Math.min(1, Math.max(0, at.get() - first));
    return all[first]! * (1 - part) + all[Math.min(count - 1, first + 1)]! * part;
  });

  const last = useRef(chosen);
  useEffect(() => {
    if (last.current === chosen) return;
    last.current = chosen;
    target.set(chosen);
    pager.current?.scrollTo({ x: chosen * width, animated: !isStill });
  }, [chosen, width, isStill, target]);

  const turned = (page: number) => {
    last.current = page;
    onChoose(page);
  };
  useAnimatedReaction(
    () => Math.min(count - 1, Math.max(0, Math.round(at.get()))),
    (page, before) => {
      if (before === null || page === before) return;
      if (target.get() === NOWHERE) scheduleOnRN(turned, page);
    }
  );
  const onScroll = useAnimatedScrollHandler({
    onBeginDrag: () => target.set(NOWHERE),
    onScroll: ({ contentOffset }) => {
      at.set(contentOffset.x / width);
      if (Math.abs(at.get() - target.get()) < 0.01) target.set(NOWHERE);
    },
  });
  return { pager, at, downs, scrolled, onScroll, width, start };
}
