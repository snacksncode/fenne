import { useFocusEffect, useRouter } from 'expo-router';
import { atom, useStore } from 'jotai';
import { useCallback } from 'react';
import type { MealDTO } from '@/data/meals';
import { useSheets } from '@/lib/sheet-context';

/** The choice of a dish that was left for writing a new recipe. */
const leftAtom = atom<{ date: string; meal?: MealDTO } | null>(null);

export function useMenuSheets() {
  const { present } = useSheets();
  const router = useRouter();
  const store = useStore();

  /** The choice of a dish for a day or, with `meal`, of another one in its place. */
  const pickDish = async (date: string, meal?: MealDTO) => {
    if ((await present('meal-pick', { data: { date, meal } })) !== 'new-recipe') return;
    store.set(leftAtom, { date, meal });
    router.push('/new-recipe');
  };
  const showOptions = async (meal: MealDTO) => {
    if ((await present('meal', { data: { meal } })) === 'change') await pickDish(meal.date, meal);
  };
  return { pickDish, showOptions };
}

/** For the screen of the Menu: a choice left for a new recipe opens again on the way back. */
export function useReturnToChoice() {
  const store = useStore();
  const { pickDish } = useMenuSheets();
  useFocusEffect(
    useCallback(() => {
      const left = store.get(leftAtom);
      if (!left) return;
      store.set(leftAtom, null);
      void pickDish(left.date, left.meal);
    }, [store, pickDish])
  );
}
