import { useRouter } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';
import { Row } from '@/components/native/row';
import { Text } from '@/components/native/text';
import { RecipePhoto } from '@/components/recipes/recipe-photo';
import { useRemoveRecipe } from '@/components/recipes/use-remove-recipe';
import { PHOTO, rowHeight } from '@/constants/design';
import type { RecipeDTO } from '@/data/recipes';
import { useLargeText } from '@/hooks/use-large-text';
import { useSheets } from '@/lib/sheet-context';

type Props = {
  recipe: RecipeDTO;
  /** What was typed in the search. */
  query?: string;
  /** The ingredients that it was found by. */
  foundBy?: string[];
  /** Before the first name that starts with it, and `''` before the others. */
  letter?: string;
};

/** A recipe among others: its name and its photo, if there is one. */
export function RecipeRow({ recipe, query, foundBy, letter }: Props) {
  const { t } = useTranslation('recipes');
  const router = useRouter();
  const { present } = useSheets();
  const remove = useRemoveRecipe();
  const { id, name } = recipe;
  const [height, setHeight] = useState<number>(rowHeight.recipe);
  // A swipe takes longer to draw than all the rest of a row, so with it the results came long after the letters.
  const isInSwipe = query === undefined;
  const row = (
    <Row
      name={name.trim()}
      query={query}
      detail={foundBy?.join(', ')}
      height="recipe"
      start={letter === undefined ? undefined : 'date'}
      leading={!!letter && <Letter rowHeight={height}>{letter}</Letter>}
      trailing={recipe.photo_id !== null && <RecipePhoto recipe={recipe} style={styles.photo} />}
      actions={[
        {
          label: t('to_menu'),
          symbol: 'calendar',
          isInSwipe,
          onPress: () => void present('recipe-plan', { data: { recipe } }),
        },
        {
          label: t('change'),
          symbol: 'edit',
          onPress: () => router.push({ pathname: '/edit-recipe/[id]', params: { id } }),
        },
        {
          label: t('remove'),
          symbol: 'trash',
          isInSwipe,
          isDestructive: true,
          onPress: () => void remove(recipe),
        },
      ]}
      onPress={() => router.push({ pathname: '/recipe/[id]', params: { id } })}
    />
  );
  return letter ? <View onLayout={({ nativeEvent }) => setHeight(nativeEvent.layout.height)}>{row}</View> : row;
}

/** On the baseline of the name, or of its first line when it has more. */
function Letter({ rowHeight: height, children }: { rowHeight: number; children: string }) {
  const isLargeText = useLargeText();
  return (
    <View style={height > rowHeight.recipe && { height: height - 2 * PADDING }}>
      {/* Among large names it is as large as they are, so that it keeps to their lines. */}
      <Text variant={isLargeText ? 'headline' : 'date'} color="labelMuted">
        {children}
      </Text>
    </View>
  );
}

/** Of a row, above and below its texts. */
const PADDING = 8;
const styles = StyleSheet.create({
  // A row with a photo is as high as the others.
  photo: { ...PHOTO, marginVertical: (rowHeight.recipe - PHOTO.height) / 2 - PADDING },
});
