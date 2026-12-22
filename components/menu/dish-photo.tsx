import { View } from 'react-native';
import { RecipePhoto } from '@/components/recipes/recipe-photo';
import { useRecipe } from '@/data/recipes';

const SIDE = 44;

/** At the end of the row of a dish. Without a photo it only keeps the row as high as the others. */
export function DishPhoto({ recipeId }: { recipeId: number | null }) {
  const { data: recipe } = useRecipe(recipeId ?? 0);
  if (!recipe || recipe.photo_id === null) return <View style={{ height: SIDE, marginLeft: -10 }} />;
  return <RecipePhoto recipe={recipe} style={{ width: SIDE, height: SIDE, borderRadius: 10 }} />;
}
