import { Plus } from 'lucide-react-native';
import { ActivityIndicator, Keyboard, StyleSheet, View } from 'react-native';
import { Text } from '@/components/native/text';
import { type DishItem, isSame } from '@/components/recipes/recipe-groups';
import { type DishTime, DishPaper } from '@/components/ui/dish-paper';
import { FoundName } from '@/components/ui/found';
import { onPhoto, onPhotoQuiet } from '@/constants/colors';
import { useColors } from '@/hooks/use-styles';
import { tied } from '@/utils/tied';

/** Touching a card does this instead of opening the recipe. */
export type Pick = { onPick: (item: DishItem) => void; /** That one is being saved. */ saving?: DishItem; /** For a card with only a name. */ nameOf: (name: string) => string };

export type RecipeCardProps = { item: DishItem; time: DishTime; query: string; pick?: Pick };

/** A recipe as in the Menu, only smaller. Its name is always whole. */
export function RecipeCard({ item, time, query, pick }: RecipeCardProps) {
  const c = useColors();
  const recipe = 'recipe' in item ? item.recipe : undefined;
  const name = recipe ? recipe.name.trim() : pick && 'name' in item ? pick.nameOf(item.name) : '';
  // Found by an ingredient, it says which one.
  const foundBy = 'recipe' in item ? item.ingredients.join(', ') : '';
  const isSaving = !!pick?.saving && isSame(pick.saving, item);
  return (
    <DishPaper
      isSmall
      time={recipe ? time : 'none'}
      recipe={recipe}
      accessibilityLabel={[name, foundBy].filter(Boolean).join(', ')}
      accessibilityState={{ busy: isSaving }}
      {...(pick ? { onPress: () => pick.onPick(item) } : recipe && { to: `/recipe/${recipe.id}` as const, onOpen: Keyboard.dismiss })}
      words={(isPhoto) => {
        const quiet = isPhoto ? onPhotoQuiet : c.onSurfaceMuted;
        const found = { query, ...(isPhoto && { color: onPhoto, quiet }) };
        return (
          <View style={s.row}>
            <View style={{ flex: 1, gap: 4 }}>
              <Text variant="cardDish" style={isPhoto && { color: onPhoto }}>{recipe ? <FoundName {...found}>{tied(name)}</FoundName> : name}</Text>
              {!!foundBy && <Text variant="subheadline" numberOfLines={1} style={{ color: quiet }}><FoundName {...found}>{foundBy}</FoundName></Text>}
            </View>
            {isSaving ? <ActivityIndicator color={isPhoto ? onPhoto : c.onSurface} /> : !recipe && <Plus size={24} color={c.accentIcon} strokeWidth={2.4} />}
          </View>
        );
      }}
    />
  );
}

const s = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
});
