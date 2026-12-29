import { CookingPot } from 'lucide-react-native';
import { type StyleProp, StyleSheet, View, type ViewStyle } from 'react-native';
import { SignPattern, SignPicture, useSignPaper } from '@/components/ui/dish-signs';
import { RecipePhoto, useHasPhoto } from '@/components/ui/recipe-photo';
import type { RecipeDTO } from '@/data/recipes';
import { useColors } from '@/hooks/use-styles';
import { signsOf } from '@/lib/dish-signs';

export type Pictured = Pick<RecipeDTO, 'id' | 'photo_id'> & Partial<Pick<RecipeDTO, 'name' | 'ingredients'>>;

const isKnown = (recipe?: Pictured): recipe is Pictured & Pick<RecipeDTO, 'name' | 'ingredients'> => !!recipe?.name && !!recipe.ingredients;

type Props = {
  recipe?: Pictured;
  signSize?: number;
  isLarge?: boolean;
  style: StyleProp<ViewStyle>;
};

export function DishPhoto({ recipe, signSize = 28, isLarge, style }: Props) {
  const c = useColors();
  const paperOf = useSignPaper();
  const { hasPhoto, onLost } = useHasPhoto(recipe);
  if (recipe && hasPhoto) {
    return <View style={[s.photo, { backgroundColor: c.photoEmpty }, style]}><RecipePhoto recipe={recipe} onLost={onLost} style={StyleSheet.absoluteFill} /></View>;
  }
  const name = recipe?.name;
  const signs = isKnown(recipe) ? signsOf(recipe) : [];
  if (!name || !signs[0]) return <View style={[s.photo, { backgroundColor: c.photoEmpty }, style]}><CookingPot size={signSize} color={c.onPhotoEmpty} strokeWidth={1.8} /></View>;
  return (
    <View style={[s.photo, { backgroundColor: paperOf(signs[0], name).paper }, style]}>
      {isLarge ? <SignPattern isWide signs={signs} /> : <SignPicture sign={signs[0]} size={signSize} />}
    </View>
  );
}

const thumbnail = { width: 56, height: 56, borderRadius: 12 } as const;
export const DishThumbnail = ({ recipe }: { recipe: Pick<RecipeDTO, 'id' | 'photo_id'> }) => (recipe.photo_id === null ? null : <DishPhoto recipe={recipe} style={thumbnail} />);

const s = StyleSheet.create({
  photo: { overflow: 'hidden', borderCurve: 'continuous', alignItems: 'center', justifyContent: 'center' },
});
