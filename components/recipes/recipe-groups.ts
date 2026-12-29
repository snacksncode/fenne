import type { FoundRecipe } from '@/components/recipes/search';
import { CATEGORIES } from '@/data/meals';
import type { MealCategory, RecipeDTO } from '@/data/recipes';

/** On a card: a recipe, or only a name that no recipe has. */
export type DishItem = FoundRecipe | { name: string };
/** The cards under one heading, or without any when it is the only group. */
export type DishGroup = { id: string; heading?: 'suggested' | 'other' | MealCategory; items: DishItem[] };

/** Under the time of the day, in the order of a day. A recipe for two times is under both, and one without any at the end. */
export function groupsByTime(recipes: RecipeDTO[]): DishGroup[] {
  const groupOf = (time: MealCategory | 'other', isIn: (times: MealCategory[]) => boolean): DishGroup => ({
    id: time, heading: time, items: recipes.filter(({ meal_types }) => isIn(meal_types)).map((recipe) => ({ recipe, ingredients: [] })),
  });
  return [...CATEGORIES.map((time) => groupOf(time, (all) => all.includes(time))), groupOf('other', (all) => all.length === 0)];
}

/** `isWide` is as wide as two others. The suggestions are all of the same height, and lower than the rest. */
export type DishRow = { key: string; isWide: boolean } & ({ heading: NonNullable<DishGroup['heading']> } | { item: DishItem; isShort: boolean });

const keyOf = (item: DishItem) => ('recipe' in item ? item.recipe.id : 'name');
/** What is remembered of an item, because a search makes new ones. */
export const isSame = (item: DishItem, other: DishItem) => ('recipe' in item && 'recipe' in other ? item.recipe.id === other.recipe.id : 'name' in item && 'name' in other && item.name === other.name);

/** One after another, for a list. A group without any cards has no heading either. */
export const rowsOf = (groups: DishGroup[]): DishRow[] =>
  groups.flatMap(({ id, heading, items }) =>
    items.length === 0 ? [] : [...(heading ? [{ key: id, heading, isWide: true }] : []), ...items.map((item) => ({ key: `${keyOf(item)}-${id}`, item, isShort: heading === 'suggested', /* A name has no picture. */ isWide: !('recipe' in item) }))]
  );
