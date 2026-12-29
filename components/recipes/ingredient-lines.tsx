import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';
import { Text } from '@/components/native/text';
import { useIngredientAmount } from '@/components/recipes/ingredient-amount';
import { isSpice } from '@/components/recipes/kitchen';
import { GroupTitle } from '@/components/ui/group-title';
import { LineRow } from '@/components/ui/line-row';
import { Pill } from '@/components/ui/pill';
import { TITLED_SPACE } from '@/constants/design';
import type { IngredientDTO, RecipeDTO } from '@/data/recipes';
import { useLargeText } from '@/hooks/use-large-text';
import { openProduct } from '@/lib/opened-product';

/** What a recipe needs. The author's own parts stay as they are, and without them the spices are apart from the rest. A row opens the card of its product. */
export function IngredientLines({ recipe }: { recipe: RecipeDTO }) {
  const { t } = useTranslation('recipes');
  if (recipe.ingredients.some(({ part }) => part))
    return (
      <>
        <GroupTitle kind="ingredients" isOverLines style={s.group}>{t('ingredients')}</GroupTitle>
        {partsOf(recipe.ingredients).map(({ name, ingredients }, index) => (
          <View key={index} style={index > 0 && s.part}>
            {name && <Text accessibilityRole="header" variant="date" style={s.name}>{name}</Text>}
            {ingredients.map((one, place) => <IngredientLine key={one.id} ingredient={one} recipeId={recipe.id} isFirst={place === 0} />)}
          </View>
        ))}
      </>
    );
  const others = recipe.ingredients.filter((one) => !isSpice(one));
  return (
    <>
      <Group kind="ingredients" ingredients={others} recipeId={recipe.id} />
      <Group kind="spices" ingredients={recipe.ingredients.filter(isSpice)} recipeId={recipe.id} />
    </>
  );
}

const partsOf = (ingredients: IngredientDTO[]) =>
  ingredients.reduce<{ name?: string | null; ingredients: IngredientDTO[] }[]>((parts, one) => {
    const last = parts.at(-1);
    if (last && last.name === one.part) last.ingredients.push(one);
    else parts.push({ name: one.part, ingredients: [one] });
    return parts;
  }, []);

function Group({ kind, ingredients, recipeId }: { kind: 'ingredients' | 'spices'; ingredients: IngredientDTO[]; recipeId: number }) {
  const { t } = useTranslation('recipes');
  if (!ingredients.length) return null;
  return (
    <>
      <GroupTitle kind={kind} isOverLines style={s.group}>{t(kind)}</GroupTitle>
      {ingredients.map((one, index) => <IngredientLine key={one.id} ingredient={one} recipeId={recipeId} isFirst={index === 0} />)}
    </>
  );
}

function IngredientLine({ ingredient, recipeId, isFirst }: { ingredient: IngredientDTO; recipeId: number; isFirst: boolean }) {
  const { product, label } = ingredient;
  const isLargeText = useLargeText();
  const name = label?.trim() || product.name.trim();
  const amount = useIngredientAmount()(ingredient, isSpice(ingredient));
  return (
    <LineRow isStacked label={[name, amount].filter(Boolean).join(', ')} isFirst={isFirst} onPress={() => openProduct({ from: 'recipe', productId: product.id, recipeId, ingredientId: ingredient.id })}>
      <Text variant="headline" style={!isLargeText && { flex: 1 }}>{name}</Text>
      <Pill amount={amount} />
    </LineRow>
  );
}

const s = StyleSheet.create({
  group: { marginTop: TITLED_SPACE },
  part: { marginTop: 20 },
  name: { marginTop: 8, marginBottom: 2 },
});
