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
import { haptics } from '@/lib/haptics';
import { showError, showMessage } from '@/lib/message';

/** Where a changed meal is now. The Menu shows that day and the row draws attention for a moment. */
export const landedAtom = atom<Pick<MealDTO, 'id' | 'date'> | null>(null);

/** Every change of the Menu. It is seen at once and tells whether it was saved. Only a removal can be undone from the bar. */
export function useMealChanges() {
  const { t } = useTranslation('meals');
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
  const make = async (change: () => Promise<unknown>) => {
    try {
      await change();
      return true;
    } catch (error) {
      haptics.refuse();
      showError(error as Error, t);
      return false;
    }
  };

  const change = (meal: MealDTO, changes: Parameters<typeof update>[0]['changes']) =>
    make(async () => {
      land({ ...meal, ...changes });
      await update({ meal, changes });
    });

  return {
    add: (name: string, { recipe_id = null, ...place }: { date: string; category: MealCategory; recipe_id?: number | null }) =>
      make(async () => land(await create({ name, recipe_id, ...place }))),
    move: (meal: MealDTO, date: string) => change(meal, { date }),
    changeCategory: (meal: MealDTO, category: MealCategory) => change(meal, { category }),
    changeDish: (meal: MealDTO, name: string, recipe_id: number | null) => change(meal, { name, recipe_id }),
    swap: (one: MealDTO, other: MealDTO) =>
      make(async () => {
        land(swapPlaces([one, other])[0]);
        await swap([one, other]);
      }),
    remove: (meal: MealDTO) =>
      make(async () => {
        await remove(meal);
        showMessage({
          text: t('removed', { name: meal.name }),
          undo: () => {
            land(meal);
            return restore(meal);
          },
        });
      }),
  };
}
