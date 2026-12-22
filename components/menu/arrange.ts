import { groupBy } from 'remeda';
import type { MealDTO } from '@/data/meals';

export type Entry =
  | { type: 'title'; date: string }
  | { type: 'meal'; date: string; meal: MealDTO }
  | { type: 'add'; date: string };

export const keyOf = (entry: Entry) => (entry.type === 'meal' ? `${entry.meal.id}` : `${entry.type} ${entry.date}`);

/** The rows of the Menu: every day has its title, its meals and a place for another one. */
export const arrange = (days: string[], meals: MealDTO[]): Entry[] => {
  const byDay = groupBy(meals, ({ date }) => date);
  return days.flatMap((date): Entry[] => [
    { type: 'title', date },
    ...(byDay[date] ?? []).map((meal): Entry => ({ type: 'meal', date, meal })),
    { type: 'add', date },
  ]);
};
