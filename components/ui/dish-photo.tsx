import { CookingPot } from 'lucide-react-native';
import { type StyleProp, StyleSheet, View, type ViewStyle } from 'react-native';
import { SignPattern, SignPicture, useSignPaper } from '@/components/ui/dish-signs';
import { RecipePhoto, useHasPhoto } from '@/components/ui/recipe-photo';
import type { RecipeDTO } from '@/data/recipes';
import { useColors } from '@/hooks/use-styles';
import { signsOf } from '@/lib/dish-signs';

/** What a picture of a dish is made of. Its ingredients are not always known yet. */
export type Pictured = Pick<RecipeDTO, 'id' | 'photo_id'> & Partial<Pick<RecipeDTO, 'name' | 'ingredients'>>;

const isKnown = (recipe?: Pictured): recipe is Pictured & Pick<RecipeDTO, 'name' | 'ingredients'> => !!recipe?.name && !!recipe.ingredients;

type Props = {
  /** Without one, e.g. for a dish that is only a name, there is a pot. */
  recipe?: Pictured;
  /** Of what is in the place of a photo. */
  signSize?: number;
  /** Large enough for the same pattern as on the card of the dish. */
  isLarge?: boolean;
  /** Its size and radius. */
  style: StyleProp<ViewStyle>;
};

/** The photo of a dish. Without one, its main ingredients, as on its card, or a pot when they say nothing. The time of the day has a symbol of its own. */
export function DishPhoto({ recipe, signSize = 28, isLarge, style }: Props) {
  const c = useColors();
  const paperOf = useSignPaper();
  const { hasPhoto, onLost } = useHasPhoto(recipe);
  if (recipe && hasPhoto) {
    return <View style={[s.photo, { backgroundColor: c.photoEmpty }, style]}><RecipePhoto recipe={recipe} onLost={onLost} style={StyleSheet.absoluteFill} /></View>;
  }
  const name = recipe?.name;
  // The recipe itself, because its signs are remembered by it.
  const signs = isKnown(recipe) ? signsOf(recipe) : [];
  if (!name || !signs[0]) return <View style={[s.photo, { backgroundColor: c.photoEmpty }, style]}><CookingPot size={signSize} color={c.onPhotoEmpty} strokeWidth={1.8} /></View>;
  return (
    <View style={[s.photo, { backgroundColor: paperOf(signs[0], name).paper }, style]}>
      {isLarge ? <SignPattern isWide signs={signs} /> : <SignPicture sign={signs[0]} size={signSize} />}
    </View>
  );
}

const thumbnail = { width: 56, height: 56, borderRadius: 12 } as const;
/** Of a recipe on a list, beside its name. The same on every list, and nothing when there is no photo. */
export const DishThumbnail = ({ recipe }: { recipe: Pick<RecipeDTO, 'id' | 'photo_id'> }) => (recipe.photo_id === null ? null : <DishPhoto recipe={recipe} style={thumbnail} />);

const s = StyleSheet.create({
  photo: { overflow: 'hidden', borderCurve: 'continuous', alignItems: 'center', justifyContent: 'center' },
});
