import { atom, useSetAtom } from 'jotai';
import { useTranslation } from 'react-i18next';
import {
  swapPlaces,
  useCreateMeal,
  useDeleteMeal,
  useRestoreMeal,
  useSwapMeals,
  useUpdateMeal,
  type MealDTO,
} from '@/data/meals';
import type { MealCategory } from '@/data/recipes';
import { daysUntil, parseISO } from '@/date-tools';
import { useToday } from '@/hooks/use-today';
import { haptics } from '@/lib/haptics';
import { showError, showMessage } from '@/lib/message';

/** Where a changed meal is now. The Menu shows that day and the row draws attention for a moment. */
export const landedAtom = atom<Pick<MealDTO, 'id' | 'date'> | null>(null);

/** Every change of the Menu. It is seen at once, can be undone and tells whether it was saved. */
export function useMealChanges() {
  const { t } = useTranslation('meals');
  const today = useToday();
  const setLanded = useSetAtom(landedAtom);
  const { mutateAsync: create } = useCreateMeal();
  const { mutateAsync: update } = useUpdateMeal();
  const { mutateAsync: remove } = useDeleteMeal();
  const { mutateAsync: restore } = useRestoreMeal();
  const { mutateAsync: swap } = useSwapMeals();

  const land = (meal: Pick<MealDTO, 'id' | 'date'>) => {
    setLanded(meal);
    setTimeout(() => setLanded((landed) => (landed === meal ? null : landed)), 1500);
  };
  /** After "na": "dziś", "piątek", "30 grudnia" */
  const dayName = (day: string) => {
    const days = daysUntil(day, today);
    const date = parseISO(day);
    if (days === 0) return t('today');
    return days > 0 && days < 7 ? t('weekdays').split(' ')[date.getDay()] : t('date', { date });
  };
  /** `change` returns what takes it back. */
  const make = async (text: string, change: () => Promise<() => Promise<unknown>>) => {
    try {
      const undo = await change();
      showMessage({ text, undo });
      return true;
    } catch (error) {
      haptics.refuse();
      showError(error as Error, t);
      return false;
    }
  };

  const change = (text: string, meal: MealDTO, changes: Parameters<typeof update>[0]['changes']) =>
    make(text, async () => {
      const changed = { ...meal, ...changes };
      land(changed);
      await update({ meal, changes });
      return () => {
        land(meal);
        const { date, category, name, recipe_id } = meal;
        return update({
          meal: changed,
          changes: 'date' in changes ? { date } : 'category' in changes ? { category } : { name, recipe_id },
        });
      };
    });

  return {
    add: (name: string, { recipe_id = null, ...place }: { date: string; category: MealCategory; recipe_id?: number | null }) =>
      make(t('added', { name }), async () => {
        const meal = await create({ name, recipe_id, ...place });
        land(meal);
        return () => remove(meal);
      }),
    move: (meal: MealDTO, date: string) => change(t('moved', { day: dayName(date) }), meal, { date }),
    changeCategory: (meal: MealDTO, category: MealCategory) =>
      change(t('changed', { name: t(`categories.${category}`) }), meal, { category }),
    changeDish: (meal: MealDTO, name: string, recipe_id: number | null) =>
      change(t('changed', { name }), meal, { name, recipe_id }),
    swap: (one: MealDTO, other: MealDTO) =>
      make(t('swapped'), async () => {
        const swapped = swapPlaces([one, other]);
        land(swapped[0]);
        await swap([one, other]);
        return () => {
          land(one);
          return swap(swapped);
        };
      }),
    remove: (meal: MealDTO) =>
      make(t('removed', { name: meal.name }), async () => {
        await remove(meal);
        return () => {
          land(meal);
          return restore(meal);
        };
      }),
  };
}
