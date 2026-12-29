import { useEffect, useEffectEvent } from 'react';

export type TabId = 'menu' | 'list' | 'home' | 'recipes';

const again = new Map<TabId, Set<() => void>>();
export const touchAgain = (tab: TabId) => again.get(tab)?.forEach((run) => run());
/** The chosen tab touched once more: to the top, and to today in the Menu. */
export function useTabAgain(tab: TabId, run: () => void) {
  const onAgain = useEffectEvent(run);
  useEffect(() => {
    const listener = () => onAgain();
    const all = again.get(tab) ?? new Set();
    again.set(tab, all.add(listener));
    return () => void all.delete(listener);
  }, [tab]);
}

const daysAsked = new Set<(date: string) => void>();
export const askForDay = (date: string) => daysAsked.forEach((show) => show(date));
/** For the Menu, which is always there: another screen wants a day to be seen. */
export function useAskedDay(run: (date: string) => void) {
  const onAsked = useEffectEvent(run);
  useEffect(() => {
    const listener = (date: string) => onAsked(date);
    daysAsked.add(listener);
    return () => void daysAsked.delete(listener);
  }, []);
}
