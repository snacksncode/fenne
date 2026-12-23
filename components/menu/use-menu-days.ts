import { useState } from 'react';
import { arrange } from '@/components/menu/arrange';
import { useMonthsMeals } from '@/data/meals';
import { getDays, getMonthRange, monthsUntil, shiftMonth } from '@/date-tools';

const MOST_BACK = 24;
const MOST_AHEAD = 12;

/**
 * The days of the Menu, a month more every time somebody gets to the end. It starts with today: earlier days wait until
 * they are asked for, so they never take attention and today is at the top for any size of text.
 */
export function useMenuDays(today: string) {
  const [back, setBack] = useState(0);
  const [ahead, setAhead] = useState(1);
  // One month more on both sides, to be ready before anybody gets there.
  const months = Array.from({ length: back + ahead + 3 }, (_, index) => shiftMonth(today, index - back - 1));
  const { meals, loaded, failed, error, retry } = useMonthsMeals(months);
  const days = months
    .filter((month) => monthsUntil(month, today) >= -back && monthsUntil(month, today) <= ahead)
    .flatMap((month) => getDays(month, getMonthRange(month).to))
    .filter((day) => back > 0 || day >= today);

  return {
    days: arrange(days, meals, loaded, failed),
    /** Why some days have no meals. */
    error,
    retry,
    hasPast: back > 0,
    showEarlier: () => setBack(Math.min(back + 1, MOST_BACK)),
    showLater: () => setAhead(Math.min(ahead + 1, MOST_AHEAD)),
    /** Makes sure that the day is among them. */
    reach: (day: string) => {
      const by = monthsUntil(day, today);
      if (day < today) setBack(Math.max(back, -by, 1));
      setAhead(Math.max(ahead, by));
    },
  };
}
