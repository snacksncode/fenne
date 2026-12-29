import { sortBy } from 'remeda';
import { CATEGORIES, type MealDTO } from '@/data/meals';
import { fromDayNumber, getDays, toDayNumber } from '@/date-tools';

/** Dishes on one day, in its order. */
export const dishesOf = (plan: MealDTO[], date: string) =>
  sortBy(plan.filter((dish) => dish.date === date), ({ category }) => CATEGORIES.indexOf(category));

/** The dish keeps its time of the day. If that time is taken, the two dishes change places. */
export function moveTo(plan: MealDTO[], id: number, date: string): MealDTO[] {
  const moved = plan.find((dish) => dish.id === id)!;
  if (moved.date === date) return plan;
  const other = plan.find((dish) => dish.date === date && dish.category === moved.category);
  return plan.map((dish) => {
    if (dish === moved) return { ...dish, date };
    return dish === other ? { ...dish, date: moved.date } : dish;
  });
}

/** Two weeks before the day that it was opened from, and two weeks after it. */
const AROUND = 14;
export const daysToArrange = (date: string) => getDays(fromDayNumber(toDayNumber(date) - AROUND), fromDayNumber(toDayNumber(date) + AROUND));

/** Between the cards of two days. */
export const BETWEEN = 18;

/** Where the card of every day is, when a dish is `row` high. An empty day is as high as one dish. */
export function layOut(plan: MealDTO[], days: string[], row: number) {
  let y = 0;
  return days.map((date) => {
    const dishes = dishesOf(plan, date);
    const card = { y, height: Math.max(1, dishes.length) * row, dishes };
    y += card.height + BETWEEN;
    return card;
  });
}
