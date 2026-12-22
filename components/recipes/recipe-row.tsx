import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Row } from '@/components/native/row';
import { Text } from '@/components/native/text';
import { RecipePhoto } from '@/components/recipes/recipe-photo';
import { useRemoveRecipe } from '@/components/recipes/use-remove-recipe';
import { PHOTO } from '@/constants/design';
import type { RecipeDTO } from '@/data/recipes';
import { useSheets } from '@/lib/sheet-context';

type Props = {
  recipe: RecipeDTO;
  /** What was typed in the search. */
  query?: string;
  /** Before the first name that starts with it, and `''` before the others. */
  letter?: string;
};

/** A recipe among others: its name and its photo, if there is one. */
export function RecipeRow({ recipe, query, letter }: Props) {
  const { t } = useTranslation('recipes');
  const router = useRouter();
  const { present } = useSheets();
  const remove = useRemoveRecipe();
  const { id, name } = recipe;
  return (
    <Row
      name={name.trim()}
      query={query}
      height="recipe"
      start={letter === undefined ? undefined : 'date'}
      leading={
        !!letter && (
          <Text variant="date" color="labelMuted">
            {letter}
          </Text>
        )
      }
      trailing={recipe.photo_id !== null && <RecipePhoto recipe={recipe} style={PHOTO} />}
      actions={[
        { label: t('to_menu'), symbol: 'calendar', isInSwipe: true, onPress: () => void present('recipe-plan', { data: { recipe } }) },
        { label: t('change'), symbol: 'edit', onPress: () => router.push({ pathname: '/edit-recipe/[id]', params: { id } }) },
        { label: t('remove'), symbol: 'trash', isInSwipe: true, isDestructive: true, onPress: () => void remove(recipe) },
      ]}
      onPress={() => router.push({ pathname: '/recipe/[id]', params: { id } })}
    />
  );
}
