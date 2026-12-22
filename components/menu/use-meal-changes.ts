import { atom, useSetAtom } from 'jotai';
import { useTranslation } from 'react-i18next';
import {
  useCreateMeal,
  useDeleteMeal,
  useSwapMeals,
  useUpdateMeal,
  type MealDTO,
} from '@/data/meals';
import type { MealCategory } from '@/data/recipes';
import { haptics } from '@/lib/haptics';
import { showError } from '@/lib/message';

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

  /** `day` is where the meal is after the change. */
  const make = async (change: () => Promise<unknown>, day?: string) => {
    try {
      await change();
      if (day) land({ date: day });
      return true;
    } catch (error) {
      haptics.refuse();
      showError(error as Error, t);
      return false;
    }
  };

  return {
    add: (name: string, { recipe_id = null, ...place }: { date: string; category: MealCategory; recipe_id?: number | null }) =>
      make(() => create({ name, recipe_id, ...place }), place.date),
    move: (meal: MealDTO, date: string) => make(() => update({ meal, changes: { date } }), date),
    changeCategory: (meal: MealDTO, category: MealCategory) => make(() => update({ meal, changes: { category } })),
    changeDish: (meal: MealDTO, name: string, recipe_id: number | null) => make(() => update({ meal, changes: { name, recipe_id } })),
    swap: (one: MealDTO, other: MealDTO) => make(() => swap([one, other]), other.date),
    remove: (meal: MealDTO) => make(() => remove(meal)),
  };
}
