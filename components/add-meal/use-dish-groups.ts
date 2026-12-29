import { sortBy } from 'remeda';
import type { DishGroup, DishItem } from '@/components/recipes/recipe-groups';
import { useRecipeSearch } from '@/components/recipes/search';
import { useSuggestedRecipes } from '@/data/meals';
import type { MealCategory, RecipeDTO } from '@/data/recipes';
import { nameKey } from '@/utils/name-key';

/** A recipe without any time is good for all of them. */
const isFor = ({ meal_types }: Pick<RecipeDTO, 'meal_types'>, category: MealCategory) => meal_types.length === 0 || meal_types.includes(category);
const toItems = (recipes: RecipeDTO[]): DishItem[] => recipes.map((recipe) => ({ recipe, ingredients: [] }));

/** One row of them. */
const MOST = 2;

/** What to eat on a day at a time: what fits the written `name` or, without one, the suggestions and the rest. */
export function useDishGroups(recipes: RecipeDTO[], { date, category, name }: { date: string; category: MealCategory; name: string }): DishGroup[] {
  const search = useRecipeSearch(recipes);
  const suggested = useSuggestedRecipes(date, category);
  if (name) {
    const found = sortBy(search(name), ({ recipe }) => Number(!isFor(recipe, category)));
    const isKnown = found.some(({ recipe }) => nameKey(recipe.name) === nameKey(name));
    return [{ id: 'found', items: isKnown ? found : [...found, { name }] }];
  }
  // The suggestions and the rest for the time change together, so that nothing moves under a finger.
  if (!suggested) return [];
  const time = suggested.category;
  const first = suggested.recipes.slice(0, MOST).flatMap(({ id }) => recipes.find((one) => one.id === id) ?? []);
  const fitting = recipes.filter((recipe) => isFor(recipe, time) && !first.includes(recipe));
  if (first.length + fitting.length === 0) return [{ id: 'all', items: toItems(recipes) }];
  return [
    { id: `suggested-${time}`, heading: 'suggested', items: toItems(first) },
    { id: time, heading: time, items: toItems(fitting) },
  ];
}
