import { Redirect, useLocalSearchParams } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { RecipeEditor } from '@/components/recipes/recipe-editor';
import { Screen } from '@/components/ui/screen';
import { Pending } from '@/components/ui/states';
import { useRecipe } from '@/data/recipes';

export default function EditRecipeScreen() {
  const { t } = useTranslation('recipes');
  const { id } = useLocalSearchParams<{ id: string }>();
  const query = useRecipe(Number(id));
  // Deleted in the meantime. The recipe's screen can bring it back.
  if (query.isSuccess && !query.data) return <Redirect href={{ pathname: '/recipe/[id]', params: { id } }} />;
  if (query.data) return <RecipeEditor recipe={query.data} />;
  return (
    <Screen leave="close" title={t('edit')} titleStyle="hidden">
      <Pending query={query} />
    </Screen>
  );
}
