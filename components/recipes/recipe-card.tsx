import { Keyboard, View } from 'react-native';
import { Text } from '@/components/native/text';
import type { FoundRecipe } from '@/components/recipes/search';
import { type DishTime, DishPaper } from '@/components/ui/dish-paper';
import { FoundName } from '@/components/ui/found';
import { onPhoto, onPhotoQuiet } from '@/constants/colors';
import type { RecipeDTO } from '@/data/recipes';
import { useColors } from '@/hooks/use-styles';
import { tied } from '@/utils/tied';

export type RecipeCardProps = {
  item: FoundRecipe;
  time: DishTime;
  query: string;
  /** Touching a card does this instead of opening the recipe. */
  onPick?: (recipe: RecipeDTO) => void;
};

/** A recipe as in the Menu, only smaller. Its name is always whole. */
export function RecipeCard({ item: { recipe, ingredients }, time, query, onPick }: RecipeCardProps) {
  const c = useColors();
  const name = recipe.name.trim();
  // Found by an ingredient, it says which one.
  const foundBy = ingredients.join(', ');
  return (
    <DishPaper
      isSmall
      time={time}
      recipe={recipe}
      accessibilityLabel={[name, foundBy].filter(Boolean).join(', ')}
      {...(onPick ? { onPress: () => onPick(recipe) } : { to: `/recipe/${recipe.id}` as const, onOpen: Keyboard.dismiss })}
      words={(isPhoto) => {
        const quiet = isPhoto ? onPhotoQuiet : c.onSurfaceMuted;
        const found = { query, ...(isPhoto && { color: onPhoto, quiet }) };
        return (
          <View style={{ gap: 4 }}>
            <Text variant="cardDish" style={isPhoto && { color: onPhoto }}><FoundName {...found}>{tied(name)}</FoundName></Text>
            {!!foundBy && <Text variant="subheadline" numberOfLines={1} style={{ color: quiet }}><FoundName {...found}>{foundBy}</FoundName></Text>}
          </View>
        );
      }}
    />
  );
}
