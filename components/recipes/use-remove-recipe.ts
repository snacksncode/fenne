import { useTranslation } from 'react-i18next';
import { useAttempt } from '@/components/products/use-changes';
import { useDeleteRecipe, useRestoreRecipe, type RecipeDTO } from '@/data/recipes';
import { showMessage } from '@/lib/message';

export function useRemoveRecipe() {
  const { t } = useTranslation('recipes');
  const attempt = useAttempt();
  const { mutateAsync: remove } = useDeleteRecipe();
  const { mutateAsync: restore } = useRestoreRecipe();
  return ({ id, name }: Pick<RecipeDTO, 'id' | 'name'>) =>
    attempt(async () => {
      await remove(id);
      showMessage({ text: t('deleted', { name }), undo: () => restore(id) });
    });
}
