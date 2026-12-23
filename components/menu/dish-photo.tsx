import { View } from 'react-native';
import { RecipePhoto } from '@/components/recipes/recipe-photo';
import { PHOTO } from '@/constants/design';
import { useRecipe } from '@/data/recipes';
import { useLargeText } from '@/hooks/use-large-text';

type Props = { recipeId: number | null; /** For lower rows. */ isSmall?: boolean };

/** At the end of the row of a dish. Without a photo it only keeps the row as high as the others. */
export function DishPhoto({ recipeId, isSmall }: Props) {
  const isLargeText = useLargeText();
  const photo = isSmall ? SMALL : PHOTO;
  const { data: recipe } = useRecipe(recipeId ?? 0);
  if (!recipe || recipe.photo_id === null) return <View style={{ height: photo.height, marginLeft: -12 }} />;
  // Next to a name of a few lines it stands by the first one.
  return <RecipePhoto recipe={recipe} style={[photo, isLargeText && { alignSelf: 'flex-start', marginTop: 4 }]} />;
}

const SMALL = { width: 36, height: 36, borderRadius: 9 };
