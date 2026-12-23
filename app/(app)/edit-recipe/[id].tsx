import { Redirect, useLocalSearchParams } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { SkeletonRows } from '@/components/native/skeleton';
import { Pending } from '@/components/native/states';
import { FormPage } from '@/components/native/form-page';
import { RecipeForm } from '@/components/recipes/recipe-form';
import { useRecipe } from '@/data/recipes';

export default function EditRecipeScreen() {
  const { t } = useTranslation('recipes');
  const { id } = useLocalSearchParams<{ id: string }>();
  const query = useRecipe(Number(id));
  // Deleted in the meantime. The recipe's screen can bring it back.
  if (query.isSuccess && !query.data) return <Redirect href={{ pathname: '/recipe/[id]', params: { id } }} />;
  if (query.data) return <RecipeForm recipe={query.data} />;
  return (
    <FormPage title={t('edit')}>
      <Pending query={query} what={t('one_not_loaded')} skeleton={<SkeletonRows hasValue />} />
    </FormPage>
  );
}
