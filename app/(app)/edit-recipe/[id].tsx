import { Redirect, useLocalSearchParams } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';
import { Placed, SectionHeader } from '@/components/native/section';
import { RowSkeleton, SkeletonRows } from '@/components/native/skeleton';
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
    <FormPage title={t('edit')} save={{ label: t('save'), isDisabled: true }}>
      <Pending
        query={query}
        what={t('one_not_loaded')}
        skeleton={
          <>
            <View style={styles.top}>
              <Placed isFirst isLast>
                <RowSkeleton />
              </Placed>
            </View>
            <SectionHeader title={t('ingredients')} />
            <SkeletonRows hasValue />
          </>
        }
      />
    </FormPage>
  );
}

const styles = StyleSheet.create({
  // As high as a name in one line with the button for a photo under it.
  top: { minHeight: 114, paddingTop: 8 },
});
