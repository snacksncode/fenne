import type { FoundRecipe } from '@/components/recipes/search';
import { CATEGORIES } from '@/data/meals';
import type { MealCategory, RecipeDTO } from '@/data/recipes';

/** The cards under one heading, or without any when it is the only group. */
export type DishGroup = { id: string; heading?: 'suggested' | 'other' | MealCategory; items: FoundRecipe[] };

/** Under the time of the day, in the order of a day. A recipe for two times is under both, and one without any at the end. */
export function groupsByTime(recipes: RecipeDTO[]): DishGroup[] {
  const groupOf = (time: MealCategory | 'other', isIn: (times: MealCategory[]) => boolean): DishGroup => ({
    id: time, heading: time, items: recipes.filter(({ meal_types }) => isIn(meal_types)).map((recipe) => ({ recipe, ingredients: [] })),
  });
  return [...CATEGORIES.map((time) => groupOf(time, (all) => all.includes(time))), groupOf('other', (all) => all.length === 0)];
}

/** The suggestions are all of the same height, and lower than the rest. */
export type DishRow = { key: string } & ({ heading: NonNullable<DishGroup['heading']> } | { item: FoundRecipe; isShort: boolean });

/** One after another, for a list. A group without any cards has no heading either. */
export function rowsOf(groups: DishGroup[]): DishRow[] {
  const times = new Map<number, number>();
  // The same in every group, so that a search keeps the card of a recipe and does not make it anew.
  const keyOf = ({ id }: RecipeDTO) => {
    const time = times.get(id) ?? 0;
    times.set(id, time + 1);
    return `${id}-${time}`;
  };
  return groups.flatMap(({ id, heading, items }) =>
    items.length === 0 ? [] : [...(heading ? [{ key: id, heading }] : []), ...items.map((item) => ({ key: keyOf(item.recipe), item, isShort: heading === 'suggested' }))]
  );
}
