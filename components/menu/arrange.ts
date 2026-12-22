import { groupBy } from 'remeda';
import type { MealDTO } from '@/data/meals';

export type Day = { date: string; meals: MealDTO[] };

/** The Menu, day by day. */
export const arrange = (days: string[], meals: MealDTO[]): Day[] => {
  const byDay = groupBy(meals, ({ date }) => date);
  return days.map((date) => ({ date, meals: byDay[date] ?? [] }));
};
