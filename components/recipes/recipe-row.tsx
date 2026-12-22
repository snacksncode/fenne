import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { StyleSheet } from 'react-native';
import { Row } from '@/components/native/row';
import { RecipePhoto } from '@/components/recipes/recipe-photo';
import { useRemoveRecipe } from '@/components/recipes/use-remove-recipe';
import type { RecipeDTO } from '@/data/recipes';
import { useSheets } from '@/lib/sheet-context';

/** A recipe among others: its name and its photo, if there is one. */
export function RecipeRow({ recipe, query }: { recipe: RecipeDTO; query: string }) {
  const { t } = useTranslation('recipes');
  const router = useRouter();
  const { present } = useSheets();
  const remove = useRemoveRecipe();
  const { id, name } = recipe;
  return (
    <Row
      name={name.trim()}
      query={query}
      trailing={recipe.photo_id !== null && <RecipePhoto recipe={recipe} style={styles.photo} />}
      actions={[
        { label: t('to_menu'), symbol: 'calendar', isInSwipe: true, onPress: () => void present('recipe-plan', { data: { recipe } }) },
        { label: t('change'), symbol: 'edit', onPress: () => router.push({ pathname: '/edit-recipe/[id]', params: { id } }) },
        { label: t('remove'), symbol: 'trash', isInSwipe: true, isDestructive: true, onPress: () => void remove(recipe) },
      ]}
      onPress={() => router.push({ pathname: '/recipe/[id]', params: { id } })}
    />
  );
}

const styles = StyleSheet.create({
  // Taller than the text, but the row stays as high as the ones without a photo.
  photo: { width: 41, height: 41, marginVertical: -8, borderRadius: 10 },
});
