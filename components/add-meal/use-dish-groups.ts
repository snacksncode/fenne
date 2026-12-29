import { sortBy } from 'remeda';
import type { DishGroup } from '@/components/recipes/recipe-groups';
import { type FoundRecipe, useRecipeSearch } from '@/components/recipes/search';
import { useSuggestedRecipes } from '@/data/meals';
import type { MealCategory, RecipeDTO } from '@/data/recipes';
import { nameKey } from '@/utils/name-key';

/** A recipe without any time is good for all of them. */
const isFor = ({ meal_types }: Pick<RecipeDTO, 'meal_types'>, category: MealCategory) => meal_types.length === 0 || meal_types.includes(category);
const toItems = (recipes: RecipeDTO[]): FoundRecipe[] => recipes.map((recipe) => ({ recipe, ingredients: [] }));

/** One row of them. */
const MOST = 2;

/** What to eat on a day at a time: what fits the written `name` or, without one, the suggestions and the rest. `isNew` when no recipe has that name. */
export function useDishGroups(recipes: RecipeDTO[], { date, category, name }: { date: string; category: MealCategory; name: string }): { groups: DishGroup[]; isNew: boolean } {
  const search = useRecipeSearch(recipes);
  const suggested = useSuggestedRecipes(date, category);
  if (name) {
    const found = sortBy(search(name), ({ recipe }) => Number(!isFor(recipe, category)));
    const isNew = !found.some(({ recipe }) => nameKey(recipe.name) === nameKey(name));
    return { groups: [{ id: 'found', items: found }], isNew };
  }
  // The suggestions and the rest for the time change together, so that nothing moves under a finger.
  if (!suggested) return { groups: [], isNew: false };
  const time = suggested.category;
  const first = suggested.recipes.slice(0, MOST).flatMap(({ id }) => recipes.find((one) => one.id === id) ?? []);
  const fitting = recipes.filter((recipe) => isFor(recipe, time) && !first.includes(recipe));
  if (first.length + fitting.length === 0) return { groups: [{ id: 'all', items: toItems(recipes) }], isNew: false };
  const groups: DishGroup[] = [
    { id: `suggested-${time}`, heading: 'suggested', items: toItems(first) },
    { id: time, heading: time, items: toItems(fitting) },
  ];
  return { groups, isNew: false };
}
