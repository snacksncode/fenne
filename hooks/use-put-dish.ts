import { useState } from 'react';
import { type MealDTO, useMealOfDay } from '@/data/meals';
import { useMealChanges } from '@/hooks/use-meal-changes';

/** Puts a dish on a day, or in the place of the planned one with the id `replace`. It is in the Menu at once. Tells later whether it was saved, and a failure is told on the screen `path`. */
export function usePutDish(date: string, replace?: string) {
  const [replaced] = useState(useMealOfDay(date, Number(replace)));
  const { add, changeDish } = useMealChanges();
  const put = (dish: Pick<MealDTO, 'name' | 'recipe_id' | 'category'>, path: string) => {
    const { name, ...rest } = dish;
    return replaced ? changeDish(replaced, dish, path) : add(name, { date, ...rest }, path);
  };
  return { replaced, put };
}
