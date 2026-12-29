import { useTranslation } from 'react-i18next';
import { useCreateMeal, useDeleteMeal, useMoveMeals, useUpdateMeal, type MealDTO, type MealMove } from '@/data/meals';
import type { MealCategory } from '@/data/recipes';
import { haptics } from '@/lib/haptics';
import { showError } from '@/lib/message';

/** Every change of the Menu. It is seen at once and tells whether it was saved. */
export function useMealChanges() {
  const { t } = useTranslation('meals');
  const { mutateAsync: create } = useCreateMeal();
  const { mutateAsync: update } = useUpdateMeal();
  const { mutateAsync: remove } = useDeleteMeal();
  const { mutateAsync: move } = useMoveMeals();

  /** `what` says what has failed. */
  const make = async (change: () => Promise<unknown>, what: string) => {
    try {
      await change();
      return true;
    } catch (error) {
      haptics.refuse();
      showError(error, t, { what });
      return false;
    }
  };

  return {
    add: (name: string, { recipe_id = null, ...place }: { date: string; category: MealCategory; recipe_id?: number | null }) =>
      make(() => create({ name, recipe_id, ...place }), t('not_added')),
    move: (moves: MealMove[]) => make(() => move(moves), t('not_moved')),
    changeCategory: (meal: MealDTO, category: MealCategory) => make(() => update({ meal, changes: { category } }), t('not_changed')),
    changeDish: (meal: MealDTO, dish: Pick<MealDTO, 'name' | 'recipe_id' | 'category'>) => make(() => update({ meal, changes: dish }), t('not_changed')),
    remove: (meal: MealDTO) => make(() => remove(meal), t('not_removed')),
  };
}
