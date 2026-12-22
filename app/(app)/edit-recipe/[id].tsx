import { Redirect, useLocalSearchParams } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Pending } from '@/components/native/states';
import { FormPage } from '@/components/recipes/form-page';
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
      <Pending query={query} />
    </FormPage>
  );
}
