import { useState } from 'react';
import { type MealDTO, useMealOfDay } from '@/data/meals';
import { useMealChanges } from '@/hooks/use-meal-changes';

export function usePutDish(date: string, replace?: string) {
  const [replaced] = useState(useMealOfDay(date, Number(replace)));
  const { add, changeDish } = useMealChanges();
  const put = (dish: Pick<MealDTO, 'name' | 'recipe_id' | 'category'>, path: string) => {
    const { name, ...rest } = dish;
    return replaced ? changeDish(replaced, dish, path) : add(name, { date, ...rest }, path);
  };
  return { replaced, put };
}
