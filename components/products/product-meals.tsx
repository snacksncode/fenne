import { useRouter } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { chevron, MealRows } from '@/components/list/item-facts';
import { Section } from '@/components/products/section';
import { Button } from '@/components/ui/button';
import { ListRow } from '@/components/ui/list-row';
import type { HomeItemDTO } from '@/data/home';
import { useMeals } from '@/data/meals';
import { useProductUsages } from '@/data/products';
import { useRecipes } from '@/data/recipes';
import { shiftMonth } from '@/date-tools';
import { useToday } from '@/hooks/use-today';

/** The planned meals that need the product, with the amount from the recipe. */
export function WaitingMeals({ productId, item }: { productId: number; item: HomeItemDTO | undefined }) {
  const { t } = useTranslation('list');
  const today = useToday();
  const { data: recipes = [] } = useRecipes();
  // The server names meals only for things at home.
  const { data: planned = [] } = useMeals(today, shiftMonth(today, 3));

  const isUsedIn = (recipeId: number | null) =>
    recipes.some(({ id, ingredients }) => id === recipeId && ingredients.some(({ product }) => product.id === productId));
  const meals = item?.meals ?? planned.filter(({ recipe_id }) => isUsedIn(recipe_id));
  if (!meals.length) return null;
  return (
    <Section title={t('for_meals')}>
      <MealRows productId={productId} meals={meals} />
    </Section>
  );
}

const FEW = 5;

/** Every recipe with the product, also one that is not planned. */
export function ProductRecipes({ productId }: { productId: number }) {
  const { t, i18n } = useTranslation('products');
  const router = useRouter();
  const { data: recipes = [] } = useProductUsages(productId);
  const [areAll, setAreAll] = useState(false);
  if (!recipes.length) return null;
  const sorted = [...recipes].sort((one, other) => one.name.localeCompare(other.name, i18n.language));
  return (
    <Section title={t('in_recipes')}>
      {sorted.slice(0, areAll ? undefined : FEW).map(({ id, name }) => (
        <ListRow
          key={id}
          isInSheet
          name={name}
          trailing={chevron}
          onPress={() => router.push({ pathname: '/recipe/[id]', params: { id } })}
        />
      ))}
      {!areAll && recipes.length > FEW && (
        <Button
          variant="link"
          title={t('all_recipes', { total: recipes.length })}
          onPress={() => setAreAll(true)}
          style={{ alignSelf: 'flex-start' }}
        />
      )}
    </Section>
  );
}
