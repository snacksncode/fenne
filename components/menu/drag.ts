import type { FlashListRef } from '@shopify/flash-list';
import { atom, useStore } from 'jotai';
import { useEffect, useRef, type RefObject } from 'react';
import { useWindowDimensions, type ViewInstance } from 'react-native';
import { usePanGesture } from 'react-native-gesture-handler';
import { useSharedValue, withSpring } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { useMealChanges } from '@/components/menu/use-meal-changes';
import { useMenuSheets } from '@/components/menu/use-menu-sheets';
import { spring } from '@/constants/motion';
import type { MealDTO } from '@/data/meals';
import { haptics } from '@/lib/haptics';

/** A day to move the meal to or, with `meal`, another meal to swap it with. */
type Target = { date: string; meal: MealDTO | null };
type Drag = { meal: MealDTO; top: number; target: Target | null };

/** The meal under the finger. */
export const dragAtom = atom<Drag | null>(null);

/** Rows on the screen, by the ids of their meals. */
const rows = new Map<number, { meal: MealDTO; view: ViewInstance }>();

/** For the `ref` of a row, which makes its meal possible to drag and to swap with. */
export const mealRow = (meal: MealDTO) => (view: ViewInstance | null) => {
  if (!view) return;
  rows.set(meal.id, { meal, view });
  return () => {
    if (rows.get(meal.id)?.view === view) rows.delete(meal.id);
  };
};

const rowAt = (y: number, margin = 0) =>
  [...rows.values()]
    .map(({ meal, view }) => ({ meal, box: view.getBoundingClientRect() }))
    .find(({ box }) => y > box.top + margin && y < box.bottom - margin);

/** The index of the day at `y` on the screen. */
export function dayAt(list: FlashListRef<string>, y: number) {
  const position = y + list.getAbsoluteLastScrollOffset() - list.getFirstItemOffset();
  let index = Math.max(list.getFirstVisibleIndex(), 0);
  for (let day = list.getLayout(index); day && day.y + day.height < position; day = list.getLayout(index)) index++;
  return index;
}

/** How near the edge the list starts to scroll. */
const EDGE = 90;
const HOLD_MS = 280;

/** Hold a meal and drag it to another day or meal. Letting it go in place opens its actions. */
export function useMealDrag(list: RefObject<FlashListRef<string> | null>, days: string[], headerHeight: number, dockHeight: number) {
  const store = useStore();
  const { showOptions } = useMenuSheets();
  const { move, swap } = useMealChanges();
  const { height } = useWindowDimensions();
  const shift = useSharedValue(0);
  const finger = useRef(0);
  const start = useRef(0);
  const frame = useRef(0);
  useEffect(() => () => cancelAnimationFrame(frame.current), []);

  const pickUp = (y: number) => {
    const row = rowAt(y);
    if (!row) return;
    cancelAnimationFrame(frame.current);
    haptics.check();
    finger.current = start.current = y;
    shift.set(0);
    store.set(dragAtom, { meal: row.meal, top: row.box.top, target: null });
    follow();
  };

  /** Every frame, because the days also move under a finger that stays at the edge. */
  const follow = () => {
    const drag = store.get(dragAtom);
    if (!drag || !list.current) return;
    const y = finger.current;
    const speed = Math.min(y - headerHeight - EDGE, 0) || Math.max(y - (height - dockHeight - EDGE), 0);
    if (speed && y !== start.current) {
      list.current.scrollToOffset({ offset: list.current.getAbsoluteLastScrollOffset() + speed / 10, animated: false });
    }
    const target = findTarget(drag.meal, y);
    if (target?.date !== drag.target?.date || target?.meal?.id !== drag.target?.meal?.id) {
      if (target) haptics.select();
      store.set(dragAtom, { ...drag, target });
    }
    frame.current = requestAnimationFrame(follow);
  };
  const findTarget = (meal: MealDTO, y: number): Target | null => {
    const date = days[dayAt(list.current!, y)];
    if (!date || date === meal.date) return null;
    const other = rowAt(y, 8)?.meal;
    return { date, meal: other?.date === date ? other : null };
  };

  const drop = (velocity: number) => {
    cancelAnimationFrame(frame.current);
    const drag = store.get(dragAtom);
    if (!drag) return;
    const { meal, target } = drag;
    if (target) {
      haptics.check();
      void (target.meal ? swap(meal, target.meal) : move(meal, target.date));
    } else if (Math.abs(finger.current - start.current) < 10) {
      void showOptions(meal);
    }
    store.set(dragAtom, { ...drag, target: null });
    settle(drag, velocity);
  };
  /** Carries the meal to its row, which shows up in the other day after a few frames. */
  const settle = (drag: Drag, velocity: number, frames = 10) => {
    const row = rows.get(drag.meal.id);
    if (frames && row?.meal.date !== (drag.target ?? drag.meal).date) {
      frame.current = requestAnimationFrame(() => settle(drag, velocity, frames - 1));
      return;
    }
    const top = row?.view.getBoundingClientRect().top ?? drag.top;
    shift.set(withSpring(top - drag.top, { ...spring, velocity }, (isFinished) => {
      if (isFinished) scheduleOnRN(letGo);
    }));
  };
  const letGo = () => store.set(dragAtom, null);

  const setFinger = (y: number) => {
    finger.current = y;
  };
  const gesture = usePanGesture({
    activateAfterLongPress: HOLD_MS,
    onActivate: ({ absoluteY }) => {
      scheduleOnRN(pickUp, absoluteY);
    },
    onUpdate: ({ absoluteY, translationY }) => {
      shift.set(translationY);
      scheduleOnRN(setFinger, absoluteY);
    },
    onDeactivate: ({ velocityY }) => {
      scheduleOnRN(drop, velocityY);
    },
  });
  return { gesture, shift };
}
