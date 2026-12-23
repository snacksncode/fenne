import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { MealSection } from '@/components/list/meal-section';
import { Pending } from '@/components/native/states';
import type { HomeItemDTO } from '@/data/home';
import { useMeals } from '@/data/meals';
import { useRecipes } from '@/data/recipes';
import { shiftMonth } from '@/date-tools';
import { useToday } from '@/hooks/use-today';

/** The planned meals that need the product. */
export function WaitingMeals({ productId, item }: { productId: number; item: HomeItemDTO | undefined }) {
  const { t } = useTranslation('products');
  const router = useRouter();
  const today = useToday();
  const { data: recipes = [] } = useRecipes();
  // The server names meals only for things at home.
  const planned = useMeals(today, shiftMonth(today, 3));

  const isUsedIn = (recipeId: number | null) =>
    recipes.some(({ id, ingredients }) => id === recipeId && ingredients.some(({ product }) => product.id === productId));
  const meals = item?.meals ?? (planned.data ?? []).filter(({ recipe_id }) => isUsedIn(recipe_id));
  // While it is being fetched nothing moves, because perhaps there are no meals at all.
  if (!item && !planned.data) return <Pending isSmall query={planned} what={t('meals_not_loaded')} skeleton={<></>} />;
  return (
    <MealSection meals={meals} onOpen={(id) => router.push({ pathname: '/recipe/[id]', params: { id } })} />
  );
}
