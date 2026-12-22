import { Image } from 'expo-image';
import type { ImageStyle, StyleProp } from 'react-native';
import { recipePhoto, type RecipeDTO } from '@/data/recipes';
import { createStyles } from '@/hooks/use-styles';

type Props = {
  recipe: Pick<RecipeDTO, 'id' | 'photo_id'>;
  /** `full` only for the top of the recipe's screen. It shows the thumbnail until it loads. */
  size?: 'thumbnail' | 'full';
  /** A picture on the phone that is being sent. */
  local?: string | null;
  /** Its width, height and radius. */
  style?: StyleProp<ImageStyle>;
};

/** The photo of a dish, cut to the given shape. Without a photo there is nothing, not even a frame. */
export function RecipePhoto({ recipe, size = 'thumbnail', local, style }: Props) {
  const styles = useStyles();
  const source = local ? { uri: local } : recipePhoto(recipe, size);
  if (!source) return null;
  return (
    <Image
      source={source}
      placeholder={size === 'full' && !local ? recipePhoto(recipe, 'thumbnail') : undefined}
      placeholderContentFit="cover"
      contentFit="cover"
      transition={200}
      recyclingKey={source.uri}
      // The name of the dish is always next to it.
      accessible={false}
      style={[styles.photo, style]}
    />
  );
}

const useStyles = createStyles((colors) => ({ photo: { borderCurve: 'continuous', backgroundColor: colors.fill } }));
