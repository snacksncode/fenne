import { createElement } from 'react';
import { View, type ViewStyle } from 'react-native';
import Animated, { type AnimatedStyle } from 'react-native-reanimated';
import { MealTile } from '@/components/menu/meal-tile';
import { useMealTime } from '@/components/menu/meal-times';
import { RecipePhoto, useLost } from '@/components/recipes/recipe-photo';
import { MEAL_PHOTO } from '@/constants/design';
import type { MealDTO } from '@/data/meals';
import { useRecipe } from '@/data/recipes';
import { useLargeText } from '@/hooks/use-large-text';
import { createStyles } from '@/hooks/use-styles';

type Props = {
  meal: Pick<MealDTO, 'recipe_id' | 'category'>;
  /** Of a day that is over. */
  isMuted?: boolean;
  style?: AnimatedStyle<ViewStyle>;
};

/**
 * At the end of the row of a planned dish, always of the same size: its photo with the time of the day in the corner or,
 * without a photo, the large tile of that time. The row says the time in words to a screen reader.
 */
export function MealPicture({ meal: { recipe_id, category }, isMuted, style }: Props) {
  const styles = useStyles();
  const isLargeText = useLargeText();
  const { icon, background, color } = useMealTime(category);
  const { data: recipe } = useRecipe(recipe_id ?? 0);
  const [lost, lose] = useLost<number>();
  const photo = recipe?.photo_id;
  const hasPhoto = !!recipe && !!photo && !lost.includes(photo);
  return (
    <Animated.View style={[isLargeText && styles.byFirstLine, style]}>
      {hasPhoto ? (
        <View style={isMuted && styles.muted}>
          <RecipePhoto recipe={recipe} onLost={() => lose(photo)} style={MEAL_PHOTO} />
          <View style={[styles.badge, { backgroundColor: background }]}>
            {createElement(icon, { size: 14, color, strokeWidth: 2.4 })}
          </View>
        </View>
      ) : (
        <View style={isMuted && styles.muted}>
          <MealTile category={category} size={MEAL_PHOTO.width} />
        </View>
      )}
    </Animated.View>
  );
}

const BADGE = 28;
const useStyles = createStyles((colors) => ({
  // Next to a name of a few lines.
  byFirstLine: { alignSelf: 'flex-start', marginTop: 4 },
  // As quiet as the name next to it.
  muted: { opacity: 0.55 },
  badge: {
    position: 'absolute',
    left: -9,
    bottom: -5,
    width: BADGE,
    height: BADGE,
    borderRadius: BADGE / 2,
    alignItems: 'center',
    justifyContent: 'center',
    // Cut out of the photo.
    borderWidth: 3,
    borderColor: colors.page,
  },
}));
