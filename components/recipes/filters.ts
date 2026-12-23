import { useTranslation } from 'react-i18next';
import { capitalize } from 'remeda';
import { useKitchen } from '@/components/recipes/kitchen';
import type { MealCategory, RecipeDTO } from '@/data/recipes';

export type RecipeFilter = 'all' | 'home' | 'quick' | MealCategory;

const MEALS: MealCategory[] = ['breakfast', 'lunch', 'dinner', 'snack', 'baking'];

/** `chosen` stays among them also when nothing fits it any more. */
export function useRecipeFilters(recipes: RecipeDTO[], chosen: RecipeFilter) {
  const { t } = useTranslation(['recipes', 'meals']);
  const isAtHome = useKitchen();
  const only = (filter: RecipeFilter) => {
    if (filter === 'all') return recipes;
    if (filter === 'quick') return recipes.filter(({ effort }) => effort === 'quick');
    if (filter === 'home') return isAtHome ? recipes.filter(isAtHome) : [];
    return recipes.filter(({ meal_types }) => meal_types.includes(filter));
  };
  const labels = { all: t('filter_all'), home: t('filter_home'), quick: capitalize(t('effort.quick')) };
  const filters = (['all', 'home', 'quick', ...MEALS] as const)
    // A filter that would show nothing is not offered.
    .filter((filter) => filter === 'all' || filter === chosen || only(filter).length > 0)
    .map((value) => ({ value, label: value in labels ? labels[value as keyof typeof labels] : capitalize(t(`meals:categories.${value as MealCategory}`)) }));

  return { filters, only };
}
