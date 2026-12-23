import { groupBy } from 'remeda';
import type { MealDTO } from '@/data/meals';

export type Day = {
  date: string;
  /** Missing until they are known. An empty list is a day without meals. */
  meals?: MealDTO[];
  /** They could not be fetched. */
  isFailed?: boolean;
};

const monthOf = (day: string) => day.slice(0, 7);

/** The Menu, day by day. `loaded` and `failed` are months, each named by any of its days. */
export const arrange = (days: string[], meals: MealDTO[], loaded: string[], failed: string[]): Day[] => {
  const byDay = groupBy(meals, ({ date }) => date);
  const [known, broken] = [loaded, failed].map((months) => new Set(months.map(monthOf)));
  return days.map((date) => {
    if (known.has(monthOf(date))) return { date, meals: byDay[date] ?? [] };
    return broken.has(monthOf(date)) ? { date, isFailed: true } : { date };
  });
};
