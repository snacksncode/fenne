import { type ReactNode, useState } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import { GestureDetector } from 'react-native-gesture-handler';
import Animated, { type SharedValue, useAnimatedStyle } from 'react-native-reanimated';
import { sortBy } from 'remeda';
import { BY, type DayPager, type Shown } from '@/components/menu/use-day-pager';
import { fromDayNumber } from '@/date-tools';
import { useIdleTurn } from '@/hooks/use-idle-turn';

type Page = { slot: number; day: number; when: number };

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
    add(slot + by * 2, day + by * 2, 0);
  }
  return pages;
}

function pagesOf(shown: Shown, rest: Shown, needed: number) {
  const pages = pagesAround(shown);
  const kept = [...pagesAround(rest)].map(([key, page]) => [key, pages.get(key) ?? { ...page, when: 0 }] as const);
  const added = [...pages].filter(([, { slot, when }]) => slot === shown.slot || slot === shown.beforeSlot || when & needed);
  return sortBy([...new Map([...kept, ...added])], ([, { slot }]) => slot, ([, { day }]) => day);
}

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

const OTHER_WAY = 700;

const InTurn = ({ isNow, pause, children }: { isNow: boolean; pause: number; children: ReactNode }) => (useIdleTurn(isNow, pause) ? children : null);

const AWAY = 4;
type SlotProps = Pick<Page, 'slot' | 'when'> & { offset: SharedValue<number>; mode: SharedValue<number>; isHidden: boolean; children: ReactNode };
function Slot({ slot, when, offset, mode, isHidden, children }: SlotProps) {
  const { width } = useWindowDimensions();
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
