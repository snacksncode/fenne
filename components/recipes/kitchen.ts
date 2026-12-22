import { useHome } from '@/data/home';
import { useList } from '@/data/list';
import { useProducts } from '@/data/products';
import type { RecipeDTO } from '@/data/recipes';

export const isSpice = ({ product }: RecipeDTO['ingredients'][number]) => product.aisle === 'przyprawy';

/** What the household has for its recipes. */
export function useKitchen() {
  const { data: items = [] } = useHome();
  const { data: rows = [] } = useList();
  const { data: products = [] } = useProducts();
  const always = products.filter(({ always_have }) => always_have).map(({ id }) => id);
  const atHome = new Set([...items.filter(({ fresh, frozen }) => fresh !== 0 || frozen !== 0).map(({ product }) => product.id), ...always]);
  // The rest waits for planned meals.
  const free = new Set([...items.filter((item) => item.free === null || item.free > 0).map(({ product }) => product.id), ...always]);
  const onList = new Set(rows.filter(({ checked_at }) => !checked_at).map(({ product }) => product.id));

  return {
    /** Something on the list still has to be bought, even when a bit of it is at home. */
    placeOf: (productId: number) => (onList.has(productId) ? 'list' : atHome.has(productId) ? 'home' : null),
    /** How many ingredients are not at home or wait for other meals. Spices do not count. */
    missing: ({ ingredients }: RecipeDTO) =>
      ingredients.filter((ingredient) => !isSpice(ingredient) && !free.has(ingredient.product.id)).length,
  };
}
