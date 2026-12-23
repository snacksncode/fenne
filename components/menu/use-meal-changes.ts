import { atom, useSetAtom } from 'jotai';
import { useTranslation } from 'react-i18next';
import { useCreateMeal, useDeleteMeal, useSwapMeals, useUpdateMeal, type MealDTO } from '@/data/meals';
import type { MealCategory } from '@/data/recipes';
import { errorMessage } from '@/i18n/error-messages';
import { ApiError } from '@/lib/errors';
import { haptics } from '@/lib/haptics';
import { showMessage } from '@/lib/message';

/** The day where a meal has just been put, for the Menu to show it. */
export const landedAtom = atom({ date: '' });

/** Every change of the Menu. It is seen at once and tells whether it was saved. */
export function useMealChanges() {
  const { t } = useTranslation('meals');
  const land = useSetAtom(landedAtom);
  const { mutateAsync: create } = useCreateMeal();
  const { mutateAsync: update } = useUpdateMeal();
  const { mutateAsync: remove } = useDeleteMeal();
  const { mutateAsync: swap } = useSwapMeals();

  /** `what` says what has failed, and `day` is where the meal is after the change. */
  const make = async (change: () => Promise<unknown>, what: string, day?: string) => {
    try {
      await change();
      if (day) land({ date: day });
      return true;
    } catch (error) {
      haptics.refuse();
      showMessage({ text: `${what} ${errorMessage(error as Error, t)}`, isOffline: !(error instanceof ApiError) });
      return false;
    }
  };

  return {
    add: (name: string, { recipe_id = null, ...place }: { date: string; category: MealCategory; recipe_id?: number | null }) =>
      make(() => create({ name, recipe_id, ...place }), t('not_added'), place.date),
    move: (meal: MealDTO, date: string) => make(() => update({ meal, changes: { date } }), t('not_moved'), date),
    changeCategory: (meal: MealDTO, category: MealCategory) => make(() => update({ meal, changes: { category } }), t('not_changed')),
    changeDish: (meal: MealDTO, name: string, recipe_id: number | null) => make(() => update({ meal, changes: { name, recipe_id } }), t('not_changed')),
    swap: (one: MealDTO, other: MealDTO) => make(() => swap([one, other]), t('not_swapped'), other.date),
    remove: (meal: MealDTO) => make(() => remove(meal), t('not_removed')),
  };
}
