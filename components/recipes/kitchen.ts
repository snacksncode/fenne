import { groupBy, sumBy } from 'remeda';
import { useHome, type HomeItemDTO } from '@/data/home';
import { useCatalog, useProducts, type CatalogDTO, type ProductDTO } from '@/data/products';
import type { IngredientDTO, RecipeDTO } from '@/data/recipes';
import { toBase } from '@/utils/to-base';

export const isSpice = ({ product }: IngredientDTO) => product.aisle === 'przyprawy';

/** The part of the products that has to be there. */
const MOST = 0.6;

type Kitchen = { items: HomeItemDTO[]; products: ProductDTO[]; catalog: CatalogDTO | undefined };

/**
 * Tells whether most of a recipe can be made of what is at home and does not wait for planned meals. Spices do not count.
 * The server chooses its ideas for the Menu the same way.
 */
export function createKitchen({ items, products, catalog }: Kitchen) {
  const atHome = new Map(items.map((item) => [item.product.id, item]));
  const known = new Map(products.map((product) => [product.id, product]));
  const catalogued = new Map(catalog?.produkty.map((entry) => [entry.id, entry]));

  /** For all lines of a recipe with the same product. */
  const isEnough = (lines: IngredientDTO[]) => {
    const { id } = lines[0].product;
    const product = known.get(id);
    if (product?.always_have) return true;
    const item = atHome.get(id);
    if (!item) return false;
    // Nobody knows how much there is, so being there is enough. The same goes for a pinch or a bunch of it.
    if (item.free === null) return true;
    const entry = catalogued.get(product?.catalog_id ?? '');
    const fromCatalog = (entry?.przeliczniki ?? []).map((conversion) => ({ ...conversion, baza: entry?.baza ?? ('szt.' as const) }));
    const counted = { unit: item.product.unit, conversions: [...(product?.conversions ?? []), ...fromCatalog] };
    const needed = sumBy(lines, ({ quantity, unit }) => toBase({ amount: quantity, unit }, counted, catalog?.miary ?? []) ?? 0);
    return item.free > 0 && needed - item.free < 0.01;
  };

  return ({ ingredients }: RecipeDTO) => {
    const needed = Object.values(groupBy(ingredients.filter((ingredient) => !isSpice(ingredient)), ({ product }) => product.id));
    return needed.length > 0 && needed.filter(isEnough).length / needed.length >= MOST;
  };
}

/** Nothing until it is known what is at home. */
export function useKitchen() {
  const { data: items } = useHome();
  const { data: products } = useProducts();
  const { data: catalog } = useCatalog();
  return items && products && createKitchen({ items, products, catalog });
}
