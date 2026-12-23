import type { FlashListRef } from '@shopify/flash-list';
import { useEffect, useRef, type RefObject } from 'react';
import { useWindowDimensions } from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { Day } from '@/components/menu/arrange';
import { useCovered } from '@/components/menu/day-scroll';
import { rowHeight } from '@/constants/design';

/** Scrolling the Menu to a day. */
export function useDayScroll(list: RefObject<FlashListRef<Day> | null>, days: Day[]) {
  const isStill = useReducedMotion();
  const insets = useSafeAreaInsets();
  const { height } = useWindowDimensions();
  const covered = useCovered();
  const goal = useRef<string | null>(null);
  const isHeld = useRef(false);
  const top = useRef<number | null>(null);
  const indexOf = (day: string) => days.findIndex(({ date }) => date === day);

  const scrollTo = async (index: number) => {
    const target = { index, viewOffset: -covered };
    const isThere = () => {
      const [layout, offset] = [list.current?.getLayout(index), list.current?.getAbsoluteLastScrollOffset()];
      return !layout || Math.abs(layout.y - covered - offset!) <= 1;
    };
    isHeld.current = false;
    if (index === 0 && top.current !== null) return list.current?.scrollToOffset({ offset: top.current, animated: !isStill });
    await list.current?.scrollToIndex({ ...target, animated: !isStill });
    // Days met for the first time on the way may be higher than expected, and then it ends next to the right one.
    for (let tries = 0; tries < 3 && !isHeld.current && !isThere(); tries++) await list.current?.scrollToIndex(target);
  };
  const follow = () => {
    if (goal.current === null || indexOf(goal.current) < 0) return;
    void scrollTo(indexOf(goal.current));
    goal.current = null;
  };
  // A distant day has to be on the list first.
  useEffect(follow);

  return {
    show: (day: string) => {
      goal.current = day;
      follow();
    },
    /** Whether the whole day can be seen between the bars. */
    isSeen: (day: string) => {
      const layout = list.current?.getLayout(indexOf(day));
      if (!layout) return false;
      const offset = list.current!.getAbsoluteLastScrollOffset();
      return layout.y >= offset + covered && layout.y + layout.height <= offset + height - insets.bottom;
    },
    /** The day whose date is at the top. */
    first: () => {
      const start = list.current!.getAbsoluteLastScrollOffset() + covered + rowHeight.empty / 2;
      return days.find((_, index) => {
        const layout = list.current!.getLayout(index);
        return layout && layout.y + layout.height > start;
      })?.date;
    },
    /** The first place the list reports is its very top. */
    keepTop: (offset: number) => {
      top.current ??= offset;
    },
    /** A finger on the list has the last word. */
    hold: () => {
      isHeld.current = true;
    },
  };
}
