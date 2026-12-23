import { useRouter } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import { Row } from '@/components/native/row';
import { Text } from '@/components/native/text';
import { RecipePhoto } from '@/components/recipes/recipe-photo';
import { useRemoveRecipe } from '@/components/recipes/use-remove-recipe';
import { PHOTO, rowHeight, type } from '@/constants/design';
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
  const [height, setHeight] = useState<number>(rowHeight.recipe);
  const row = (
    <Row
      name={name.trim()}
      query={query}
      height="recipe"
      start={letter === undefined ? undefined : 'date'}
      leading={!!letter && <Letter rowHeight={height}>{letter}</Letter>}
      trailing={recipe.photo_id !== null && <RecipePhoto recipe={recipe} style={styles.photo} />}
      actions={[
        {
          label: t('to_menu'),
          symbol: 'calendar',
          isInSwipe: true,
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
          isInSwipe: true,
          isDestructive: true,
          onPress: () => void remove(recipe),
        },
      ]}
      onPress={() => router.push({ pathname: '/recipe/[id]', params: { id } })}
    />
  );
  return letter ? <View onLayout={({ nativeEvent }) => setHeight(nativeEvent.layout.height)}>{row}</View> : row;
}

/** In the line of the name, which is the first one when a long name has more. */
function Letter({ rowHeight: height, children }: { rowHeight: number; children: string }) {
  const { fontScale } = useWindowDimensions();
  // Smaller than the largest names, so that there is always some air between them.
  const lineHeight = (type.headline.lineHeight * Math.min(fontScale, NAME)) / Math.min(fontScale, LETTER);
  return (
    <View style={height > rowHeight.recipe && { height: height - 2 * PADDING }}>
      <Text variant="date" color="labelMuted" maxFontSizeMultiplier={LETTER} style={{ lineHeight }}>
        {children}
      </Text>
    </View>
  );
}

/** The most that a letter and a name can grow. */
const LETTER = 1.5;
const NAME = 2.4;
/** Of a row, above and below its texts. */
const PADDING = 8;
const styles = StyleSheet.create({
  // A row with a photo is as high as the others.
  photo: { ...PHOTO, marginVertical: (rowHeight.recipe - PHOTO.height) / 2 - PADDING },
});
