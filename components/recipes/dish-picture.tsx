import { createElement } from 'react';
import { View, type ViewStyle } from 'react-native';
import Animated, { type AnimatedStyle } from 'react-native-reanimated';
import { useMealTime } from '@/components/menu/meal-times';
import { DishPlaceholder } from '@/components/recipes/dish-placeholder';
import { RecipePhoto, useLost } from '@/components/recipes/recipe-photo';
import { MEAL_PHOTO, PHOTO, rowHeight } from '@/constants/design';
import type { MealCategory, RecipeDTO } from '@/data/recipes';
import { useLargeText } from '@/hooks/use-large-text';
import { createStyles } from '@/hooks/use-styles';

type Props = {
  /** Without one, e.g. for a dish that is only a name, something stands in for its photo. */
  recipe?: Pick<RecipeDTO, 'id' | 'photo_id'>;
  /** Of a planned dish: a larger picture with the time of the day in its corner. The row says that time in words. */
  category?: MealCategory;
  /** Of a day that is over. */
  isMuted?: boolean;
  style?: AnimatedStyle<ViewStyle>;
};

/** At the end of the row of a dish. Always there and always of the same size, also when there is no photo. */
export function DishPicture({ recipe, category, isMuted, style }: Props) {
  const styles = useStyles();
  const isLargeText = useLargeText();
  const [lost, lose] = useLost<number>();
  const photo = recipe?.photo_id ?? null;
  const shape = category ? MEAL_PHOTO : PHOTO;
  return (
    <Animated.View style={[!category && styles.inList, isLargeText && styles.byFirstLine, style]}>
      <View style={isMuted && styles.muted}>
        {recipe && photo !== null && !lost.includes(photo) ? (
          <RecipePhoto recipe={recipe} onLost={() => lose(photo)} style={shape} />
        ) : (
          <DishPlaceholder shape={shape} hasBadge={!!category} />
        )}
        {category && <Badge category={category} />}
      </View>
    </Animated.View>
  );
}

function Badge({ category }: { category: MealCategory }) {
  const styles = useStyles();
  const { icon, background, color } = useMealTime(category);
  return (
    <View style={[styles.badge, { backgroundColor: background }]}>
      {createElement(icon, { size: 14, color, strokeWidth: 2.4 })}
    </View>
  );
}

/** Of a row, above and below its texts. */
const PADDING = 8;
const BADGE = 28;
const useStyles = createStyles((colors) => ({
  // It does not make the row higher.
  inList: { marginVertical: (rowHeight.recipe - PHOTO.height) / 2 - PADDING },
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
    // Cut out of the picture.
    borderWidth: 3,
    borderColor: colors.page,
  },
}));
