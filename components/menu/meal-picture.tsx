import type { ViewStyle } from 'react-native';
import type { AnimatedStyle } from 'react-native-reanimated';
import { DishPicture } from '@/components/recipes/dish-picture';
import type { MealDTO } from '@/data/meals';
import { useRecipe } from '@/data/recipes';

type Props = {
  meal: Pick<MealDTO, 'recipe_id' | 'category'>;
  /** Of a day that is over. */
  isMuted?: boolean;
  style?: AnimatedStyle<ViewStyle>;
};

/** The picture of a planned dish, with the time of the day in its corner. The row says that time to a screen reader. */
export function MealPicture({ meal: { recipe_id, category }, ...props }: Props) {
  const { data: recipe } = useRecipe(recipe_id ?? 0);
  return <DishPicture recipe={recipe} category={category} {...props} />;
}
