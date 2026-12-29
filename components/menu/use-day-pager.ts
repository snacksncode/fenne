import { useEffect, useState } from 'react';
import { useWindowDimensions } from 'react-native';
import { usePanGesture } from 'react-native-gesture-handler';
import { useDerivedValue, useSharedValue, withSpring } from 'react-native-reanimated';
import { scheduleOnRN, scheduleOnUI } from 'react-native-worklets';
import { WEEK_ROW, type Way } from '@/components/menu/calendar';
import { spring } from '@/constants/motion';
import { monthOfDay, toDayNumber, weeksOfMonth } from '@/date-tools';
import { haptics } from '@/lib/haptics';

/** The month opens like something that is let go: quick at first, and it takes the speed of the finger. */
const unfold = { damping: 30, stiffness: 300, mass: 1 };
/** So far a finger has to pull the month, and this much of it is seen on the way there. */
const ENOUGH = 44;
const PEEK = 0.16;

/** What stands next to the chosen day: the next day, the same day of the next week or the day it was before a jump. Bits, because one page can be all of them. */
export const BY = { day: 1, week: 2, jump: 4 };
/** Everything around the chosen day, also what is not seen from it. */
const ALL = -1;
/** Days are the numbers from `date-tools`. */
export type Shown = { slot: number; day: number; beforeSlot: number; before: number };

/** -1, 0 or 1: where a finger that has just let go was heading. */
const direction = (moved: number, velocity: number) => {
  'worklet';
  const end = moved + velocity * 0.18;
  if (end > 0.4 && moved > 0) return 1;
  if (end < -0.4 && moved < 0) return -1;
  return 0;
};

export type DayPager = ReturnType<typeof useDayPager>;

/** The chosen day and the month above it: what is in view, and every way to go somewhere else. The fingers never wait for the JS thread, which hears only where they ended. */
export function useDayPager(today: string) {
  const { width } = useWindowDimensions();
  const [start] = useState(() => toDayNumber(today));
  const [shown, setShown] = useState<Shown>({ slot: 0, day: start, beforeSlot: 0, before: start });
  const [isOpen, setIsOpen] = useState(false);
  /** The month in view. A closed one is always the one with the chosen day. */
  const [month, setMonth] = useState(() => monthOfDay(start));
  /** The months next to it are drawn only once it is open, or that would stop its motion, and also while it closes. */
  const [hasNext, setHasNext] = useState(false);
  const shownMonth = monthOfDay(shown.day);
  /** The bits of `BY` whose pages have to be there now. None while a day slides in, because drawing would stop it on the way, and under a finger only the ones that it can reach. */
  const [needed, setNeeded] = useState(ALL);
  useEffect(() => {
    if (needed === ALL) return;
    const timer = setTimeout(() => setNeeded(ALL), spring.duration + 50);
    return () => clearTimeout(timer);
  }, [needed, shown]);

  // Slots are places next to each other that only go up or down, so nothing is moved back after a swipe.
  const offset = useSharedValue(0);
  const slot = useSharedValue(0);
  const day = useSharedValue(start);
  const before = useSharedValue(start);
  const mode = useSharedValue(BY.day);
  const from = useSharedValue(0);
  const startX = useSharedValue(0);
  // The month: how much of it is open, and which one is in view.
  const open = useSharedValue(0);
  const openStart = useSharedValue(0);
  const pullStart = useSharedValue(0);
  /** This pull has already done its work. */
  const isPulled = useSharedValue(false);
  const page = useSharedValue(monthOfDay(start));
  const isTurningMonth = useSharedValue(false);

  const show = (next: Shown) => {
    haptics.select();
    setShown(next);
    setNeeded(0);
    setMonth(monthOfDay(next.day));
    if (!isOpen) setHasNext(false);
  };

  const turned = (next: boolean) => {
    haptics.select();
    setIsOpen(next);
    if (!next) setMonth(shownMonth);
  };

  const begin = (by: number, x: number) => {
    'worklet';
    scheduleOnRN(setNeeded, by);
    mode.set(by);
    from.set(offset.get());
    startX.set(x);
    offset.set(offset.get());
  };
  const move = (x: number) => {
    'worklet';
    const part = Math.min(1, Math.max(-1, from.get() - (x - startX.get()) / width - slot.get()));
    offset.set(slot.get() + part);
  };
  /** Only the month next to the one in view is drawn, so one that is further away is there at once. */
  const turnTo = (next: number) => {
    'worklet';
    if (open.get() < 0.001 || Math.abs(page.get() - next) > 1) page.set(next);
    else page.set(withSpring(next, spring));
  };
  const release = (velocityX: number) => {
    'worklet';
    const velocity = -velocityX / width;
    const by = direction(offset.get() - slot.get(), velocity);
    if (by !== 0) {
      const next = day.get() + by * (mode.get() === BY.week ? 7 : 1);
      const was = { beforeSlot: slot.get(), before: day.get() };
      before.set(was.before);
      slot.set(was.beforeSlot + by);
      day.set(next);
      turnTo(monthOfDay(next));
      scheduleOnRN(show, { slot: was.beforeSlot + by, day: next, ...was });
    }
    offset.set(withSpring(slot.get(), { ...spring, velocity }));
  };
  const openTo = (next: number, velocity = 0) => {
    'worklet';
    // Closed, it is exactly the strip, so there it does not swing.
    open.set(withSpring(next, { ...unfold, velocity, overshootClamping: next === 0 }, (isWhole) => {
      'worklet';
      if (isWhole && next === 1) scheduleOnRN(setHasNext, true);
    }));
    if (next === 0) turnTo(monthOfDay(day.get()));
  };

  const days = usePanGesture({
    activeOffsetX: [-10, 10],
    failOffsetY: [-12, 12],
    onActivate: (event) => {
      'worklet';
      begin(BY.day, event.translationX);
    },
    onUpdate: (event) => {
      'worklet';
      move(event.translationX);
    },
    onDeactivate: (event) => {
      'worklet';
      release(event.velocityX);
    },
  });
  // Sideways on the calendar: the next week, or the next month when it is open.
  const weeks = usePanGesture({
    activeOffsetX: [-8, 8],
    failOffsetY: [-12, 12],
    onActivate: (event) => {
      'worklet';
      isTurningMonth.set(open.get() > 0.5);
      if (!isTurningMonth.get()) return begin(BY.week, event.translationX);
      from.set(page.get());
      startX.set(event.translationX);
    },
    onUpdate: (event) => {
      'worklet';
      if (!isTurningMonth.get()) return move(event.translationX);
      const by = -(event.translationX - startX.get()) / width;
      page.set(from.get() + Math.min(1, Math.max(-1, by)));
    },
    onDeactivate: (event) => {
      'worklet';
      if (!isTurningMonth.get()) return release(event.velocityX);
      const velocity = -event.velocityX / width;
      const first = Math.round(from.get());
      const next = Math.min(first + 1, Math.max(first - 1, Math.round(page.get() + velocity * 0.18)));
      page.set(withSpring(next, { ...spring, velocity }));
      scheduleOnRN(setMonth, next);
    },
  });
  // After a short way it opens or closes by itself, also under the finger, so it is never left halfway.
  const pull = usePanGesture({
    activeOffsetY: [-10, 10],
    failOffsetX: [-14, 14],
    onActivate: (event) => {
      'worklet';
      openStart.set(Math.round(open.get()));
      pullStart.set(event.translationY);
      isPulled.set(false);
    },
    onUpdate: (event) => {
      'worklet';
      if (isPulled.get()) return;
      const [isClosed, moved] = [openStart.get() === 0, event.translationY - pullStart.get()];
      const way = isClosed ? moved : -moved;
      if (way < ENOUGH) return open.set(openStart.get() + (Math.max(0, way) / ENOUGH) * PEEK * (isClosed ? 1 : -1));
      isPulled.set(true);
      openTo(isClosed ? 1 : 0, event.velocityY / (WEEK_ROW * (weeksOfMonth(Math.round(page.get())) - 1)));
      scheduleOnRN(turned, isClosed);
    },
    onDeactivate: () => {
      'worklet';
      if (!isPulled.get()) openTo(openStart.get());
    },
  });

  const turn = (next: boolean) => {
    turned(next);
    openTo(next ? 1 : 0);
  };
  /** Shows a day and closes the month, if it is open. */
  const jump = (next: number) => {
    const was = { beforeSlot: slot.get(), before: day.get() };
    if (next === was.before) {
      if (isOpen) turn(false);
      return;
    }
    const nextSlot = was.beforeSlot + (next > was.before ? 1 : -1);
    const isFromMonth = isOpen;
    mode.set(BY.jump);
    show({ slot: nextSlot, day: next, ...was });
    setIsOpen(false);
    // The page of the chosen day has to be there before it slides in.
    requestAnimationFrame(() =>
      scheduleOnUI(() => {
        'worklet';
        before.set(was.before);
        slot.set(nextSlot);
        day.set(next);
        offset.set(isFromMonth ? nextSlot : withSpring(nextSlot, spring));
        if (isFromMonth) openTo(0);
        else page.set(monthOfDay(next));
      })
    );
  };

  // The strip goes from the chosen day to the one next to it, together with the page.
  const way = useDerivedValue<Way>(() => {
    const part = offset.get() - slot.get();
    const to = mode.get() === BY.jump ? before.get() : day.get() + Math.sign(part) * (mode.get() === BY.week ? 7 : 1);
    return { from: day.get(), to, part: Math.abs(part) };
  });

  /** So many weeks away, or months when they are open. For a screen reader, which cannot swipe. */
  const turnBy = (by: number) => {
    if (!isOpen) return jump(shown.day + by * 7);
    setMonth(month + by);
    page.set(withSpring(month + by, spring));
  };

  return {
    shown,
    needed,
    isResting: needed === ALL,
    isOpen,
    month,
    /** All that can be drawn, so that their dishes are there in time. */
    months: [month, shownMonth].flatMap((one) => [one - 1, one, one + 1]),
    drawnMonths: [...new Set([month, shownMonth, ...(hasNext ? [month - 1, month + 1] : [])])],
    offset, mode, open, page, day, way,
    gestures: { days, weeks, pull },
    jump, turn, turnBy,
  };
}
