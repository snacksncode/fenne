import { sortBy } from 'remeda';
import { CATEGORIES, type MealDTO } from '@/data/meals';
import { fromDayNumber, getDays, toDayNumber } from '@/date-tools';

export const dishesOf = (plan: MealDTO[], date: string) =>
  sortBy(plan.filter((dish) => dish.date === date), ({ category }) => CATEGORIES.indexOf(category));

export function moveTo(plan: MealDTO[], id: number, date: string): MealDTO[] {
  const moved = plan.find((dish) => dish.id === id)!;
  if (moved.date === date) return plan;
  const other = plan.find((dish) => dish.date === date && dish.category === moved.category);
  return plan.map((dish) => {
    if (dish === moved) return { ...dish, date };
    return dish === other ? { ...dish, date: moved.date } : dish;
  });
}

const AROUND = 14;
export const daysToArrange = (date: string) => getDays(fromDayNumber(toDayNumber(date) - AROUND), fromDayNumber(toDayNumber(date) + AROUND));

export const BETWEEN = 18;

export function layOut(plan: MealDTO[], days: string[], row: number) {
  let y = 0;
  return days.map((date) => {
    const dishes = dishesOf(plan, date);
    const card = { y, height: Math.max(1, dishes.length) * row, dishes };
    y += card.height + BETWEEN;
    return card;
  });
}
