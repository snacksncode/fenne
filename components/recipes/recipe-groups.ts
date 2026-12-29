import type { FoundRecipe } from '@/components/recipes/search';
import { CATEGORIES } from '@/data/meals';
import type { MealCategory, RecipeDTO } from '@/data/recipes';

export type DishGroup = { id: string; heading?: 'suggested' | 'other' | MealCategory; items: FoundRecipe[] };

export function groupsByTime(recipes: RecipeDTO[]): DishGroup[] {
  const groupOf = (time: MealCategory | 'other', isIn: (times: MealCategory[]) => boolean): DishGroup => ({
    id: time, heading: time, items: recipes.filter(({ meal_types }) => isIn(meal_types)).map((recipe) => ({ recipe, ingredients: [] })),
  });
  return [...CATEGORIES.map((time) => groupOf(time, (all) => all.includes(time))), groupOf('other', (all) => all.length === 0)];
}

export type DishRow = { key: string } & ({ heading: NonNullable<DishGroup['heading']> } | { item: FoundRecipe; isShort: boolean });

export function rowsOf(groups: DishGroup[]): DishRow[] {
  const times = new Map<number, number>();
  const keyOf = ({ id }: RecipeDTO) => {
    const time = times.get(id) ?? 0;
    times.set(id, time + 1);
    return `${id}-${time}`;
  };
  return groups.flatMap(({ id, heading, items }) =>
    items.length === 0 ? [] : [...(heading ? [{ key: id, heading }] : []), ...items.map((item) => ({ key: keyOf(item.recipe), item, isShort: heading === 'suggested' }))]
  );
}
