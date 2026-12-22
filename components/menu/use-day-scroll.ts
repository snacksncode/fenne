import type { FlashListRef } from '@shopify/flash-list';
import { useEffect, useRef, type RefObject } from 'react';
import { Platform, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { Entry } from '@/components/menu/arrange';

/** The navigation bar with a small title. On Android the list starts below it. */
const BAR = 44;

/** Scrolling the Menu to a day. */
export function useDayScroll(list: RefObject<FlashListRef<Entry> | null>, entries: Entry[]) {
  const insets = useSafeAreaInsets();
  const { height } = useWindowDimensions();
  const covered = Platform.OS === 'ios' ? insets.top + BAR : 0;
  const goal = useRef<string | null>(null);
  const isHeld = useRef(false);
  const top = useRef<number | null>(null);

  const scrollTo = async (index: number) => {
    const target = { index, viewOffset: -covered };
    const isThere = () => {
      const [layout, offset] = [list.current?.getLayout(index), list.current?.getAbsoluteLastScrollOffset()];
      return !layout || Math.abs(layout.y - covered - offset!) <= 1;
    };
    isHeld.current = false;
    if (index === 0 && top.current !== null) return list.current?.scrollToOffset({ offset: top.current, animated: true });
    await list.current?.scrollToIndex({ ...target, animated: true });
    // Rows met for the first time on the way may be higher than expected, and then it ends next to the day.
    for (let tries = 0; tries < 3 && !isHeld.current && !isThere(); tries++) await list.current?.scrollToIndex(target);
  };
  const follow = () => {
    const index = entries.findIndex(({ date }) => date === goal.current);
    if (index < 0) return;
    goal.current = null;
    void scrollTo(index);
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
      const start = list.current?.getLayout(entries.findIndex(({ date }) => date === day));
      const end = list.current?.getLayout(entries.findLastIndex(({ date }) => date === day));
      if (!start || !end) return false;
      const offset = list.current!.getAbsoluteLastScrollOffset();
      return start.y >= offset + covered && end.y + end.height <= offset + height - insets.bottom;
    },
    /** The first place the list reports is its very top, with the large title. */
    keepTop: (offset: number) => {
      top.current ??= offset;
    },
    /** A finger on the list has the last word. */
    hold: () => {
      isHeld.current = true;
    },
  };
}
