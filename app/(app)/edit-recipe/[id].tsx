import { Redirect, useLocalSearchParams } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Pending } from '@/components/native/states';
import { RecipeForm } from '@/components/recipes/recipe-form';
import { LinesSkeleton } from '@/components/recipes/skeletons';
import { CloseButton } from '@/components/ui/bars';
import { MARGIN } from '@/constants/design';
import { useRecipe } from '@/data/recipes';

export default function EditRecipeScreen() {
  const { t } = useTranslation('recipes');
  const { top } = useSafeAreaInsets();
  const { id } = useLocalSearchParams<{ id: string }>();
  const query = useRecipe(Number(id));
  if (query.isSuccess && !query.data) return <Redirect href={{ pathname: '/recipe/[id]', params: { id } }} />;
  if (query.data) return <RecipeForm recipe={query.data} />;
  return (
    <View style={{ flex: 1, gap: 24, paddingTop: top + 4, paddingHorizontal: MARGIN }}>
      <CloseButton />
      <Pending query={query} what={t('one_not_loaded')} skeleton={<LinesSkeleton />} />
    </View>
  );
}
