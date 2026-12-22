import { useTranslation } from 'react-i18next';
import { capitalize, sortBy } from 'remeda';
import { isSpice, useKitchen } from '@/components/recipes/kitchen';
import type { MealCategory, RecipeDTO } from '@/data/recipes';

export type RecipeFilter = 'all' | 'home' | 'quick' | MealCategory;

const MEALS: MealCategory[] = ['breakfast', 'lunch', 'dinner', 'snack', 'baking'];
/** The same as in the ideas for the Menu. */
const MOST_AT_HOME = 0.6;

export function useRecipeFilters(recipes: RecipeDTO[]) {
  const { t } = useTranslation(['recipes', 'meals']);
  const { missing } = useKitchen();

  const share = (recipe: RecipeDTO) => {
    const count = recipe.ingredients.filter((ingredient) => !isSpice(ingredient)).length;
    return count ? 1 - missing(recipe) / count : 0;
  };
  const only = (filter: RecipeFilter) => {
    if (filter === 'all') return recipes;
    if (filter === 'quick') return recipes.filter(({ effort }) => effort === 'quick');
    if (filter === 'home') return sortBy(recipes.filter((recipe) => share(recipe) >= MOST_AT_HOME), [share, 'desc']);
    return recipes.filter(({ meal_types }) => meal_types.includes(filter));
  };
  const labels = { all: t('filter_all'), home: t('filter_home'), quick: capitalize(t('effort.quick')) };
  const filters = (['all', 'home', 'quick', ...MEALS] as const)
    // A filter that would show nothing is not offered.
    .filter((filter) => filter === 'all' || only(filter).length > 0)
    .map((value) => ({ value, label: value in labels ? labels[value as keyof typeof labels] : capitalize(t(`meals:categories.${value as MealCategory}`)) }));

  return { filters, only, missing };
}
