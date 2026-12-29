import { type ReactNode, useState } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import { GestureDetector } from 'react-native-gesture-handler';
import Animated, { type SharedValue, useAnimatedStyle } from 'react-native-reanimated';
import { sortBy } from 'remeda';
import { BY, type DayPager, type Shown } from '@/components/menu/use-day-pager';
import { fromDayNumber } from '@/date-tools';
import { useIdleTurn } from '@/hooks/use-idle-turn';

type Page = { slot: number; day: number; /** The bits of `BY` with which it is in sight. */ when: number };

/** The chosen day and the ones that a finger or a jump can bring in from either side. */
function pagesAround({ slot, day, beforeSlot, before }: Shown) {
  const pages = new Map<string, Page>();
  const add = (at: number, which: number, when: number) => {
    const key = `${at}:${which}`;
    pages.set(key, { slot: at, day: which, when: (pages.get(key)?.when ?? 0) | when });
  };
  add(slot, day, BY.day | BY.week | BY.jump);
  if (beforeSlot !== slot) add(beforeSlot, before, BY.jump);
  for (const by of [-1, 1]) {
    add(slot + by, day + by, BY.day);
    add(slot + by, day + by * 7, BY.week);
    // Not seen yet, but it is the next one after this swipe.
    add(slot + by * 2, day + by * 2, 0);
  }
  return pages;
}

/** The pages around the day where everything last stood still, `rest`, and of the ones around the chosen day only what is needed, so that as little as possible is drawn while something moves. */
function pagesOf(shown: Shown, rest: Shown, needed: number) {
  const pages = pagesAround(shown);
  const kept = [...pagesAround(rest)].map(([key, page]) => [key, pages.get(key) ?? { ...page, when: 0 }] as const);
  const added = [...pages].filter(([, { slot, when }]) => slot === shown.slot || slot === shown.beforeSlot || when & needed);
  // Always in the same order, because a page that only changes its place among the others is drawn anew.
  return sortBy([...new Map([...kept, ...added])], ([, { slot }]) => slot, ([, { day }]) => day);
}

/** A page for every day, swiped sideways. */
export function DayPages({ pager, children }: { pager: DayPager; children: (date: string) => ReactNode }) {
  const { shown, needed, isResting, offset, mode, gestures } = pager;
  const [rest, setRest] = useState(shown);
  if (isResting && rest !== shown) setRest(shown);
  const lastWay = Math.abs(shown.day - shown.before) < 7 ? BY.day : BY.week;
  return (
    <GestureDetector gesture={gestures.days}>
      <View style={{ flex: 1, overflow: 'hidden' }}>
        {pagesOf(shown, rest, needed).map(([key, { slot, day, when }]) => (
          <Slot key={key} slot={slot} when={when} offset={offset} mode={mode} isHidden={slot !== shown.slot}>
            <InTurn isNow={slot === shown.slot} pause={when === 0 || when & (isResting ? lastWay : needed) ? 0 : OTHER_WAY}>{children(fromDayNumber(day))}</InTurn>
          </Slot>
        ))}
      </View>
    </GestureDetector>
  );
}

/** Somebody who goes day by day rarely goes a week further next, and the other way round, so those pages wait for a longer rest. */
const OTHER_WAY = 700;

/** One day at a time, so that the next touch never waits for a few of them. */
const InTurn = ({ isNow, pause, children }: { isNow: boolean; pause: number; children: ReactNode }) => (useIdleTurn(isNow, pause) ? children : null);

/** Further than any day that is in sight. */
const AWAY = 4;
type SlotProps = Pick<Page, 'slot' | 'when'> & { offset: SharedValue<number>; mode: SharedValue<number>; isHidden: boolean; children: ReactNode };
function Slot({ slot, when, offset, mode, isHidden, children }: SlotProps) {
  const { width } = useWindowDimensions();
  // It is moved away and never transparent, because iOS stops drawing the glass on it then.
  const place = useAnimatedStyle(() => ({ transform: [{ translateX: (when & mode.get()) === 0 ? AWAY * width : (slot - offset.get()) * width }] }));
  return (
    <Animated.View
      pointerEvents={isHidden ? 'none' : 'auto'}
      accessibilityElementsHidden={isHidden}
      importantForAccessibility={isHidden ? 'no-hide-descendants' : 'auto'}
      style={[StyleSheet.absoluteFill, place]}
    >
      {children}
    </Animated.View>
  );
}
