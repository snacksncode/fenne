import { View, type ViewStyle } from 'react-native';
import Animated, { type AnimatedStyle } from 'react-native-reanimated';
import { RecipePhoto } from '@/components/recipes/recipe-photo';
import { PHOTO } from '@/constants/design';
import { useRecipe } from '@/data/recipes';
import { useLargeText } from '@/hooks/use-large-text';

type Props = { recipeId: number | null; /** For lower rows. */ isSmall?: boolean; style?: AnimatedStyle<ViewStyle> };

/** At the end of the row of a dish. Without a photo it only keeps the row as high as the others. */
export function DishPhoto({ recipeId, isSmall, style }: Props) {
  const isLargeText = useLargeText();
  const photo = isSmall ? SMALL : PHOTO;
  const { data: recipe } = useRecipe(recipeId ?? 0);
  if (!recipe || recipe.photo_id === null) return <View style={{ height: photo.height, marginLeft: -12 }} />;
  // Next to a name of a few lines it stands by the first one.
  return (
    <Animated.View style={[isLargeText && { alignSelf: 'flex-start', marginTop: 4 }, style]}>
      <RecipePhoto recipe={recipe} style={photo} />
    </Animated.View>
  );
}

const SMALL = { width: 36, height: 36, borderRadius: 9 };
