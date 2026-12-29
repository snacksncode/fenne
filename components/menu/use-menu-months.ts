import { groupBy } from 'remeda';
import { useMonthsMeals, type MealDTO } from '@/data/meals';
import { firstDayOf, fromDayNumber } from '@/date-tools';

/** What is planned on every day that has something. */
export type ByDay = Partial<Record<string, MealDTO[]>>;
export type DayFailure = { error: Error; retry: () => unknown };

/** Months are numbers, as in `monthOfDay`. */
export function useMenuMonths(months: number[]) {
  const { meals, loaded, failed, error, retry } = useMonthsMeals(
    [...new Set(months)].sort((a, b) => a - b).map((month) => fromDayNumber(firstDayOf(month)))
  );
  const isIn = (all: string[], date: string) => all.some((month) => month.slice(0, 7) === date.slice(0, 7));
  const byDay: ByDay = groupBy(meals, ({ date }) => date);
  return {
    byDay,
    /** Missing until they are known. An empty list is a day without dishes. */
    mealsOf: (date: string) => (isIn(loaded, date) ? (byDay[date] ?? []) : undefined),
    failureOf: (date: string): DayFailure | undefined => (error && isIn(failed, date) ? { error, retry } : undefined),
  };
}
