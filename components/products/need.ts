import { type ProductDTO, useCatalog, useConversions } from '@/data/products';
import { type Amount, inBase, PACK, tidy } from '@/lib/amount';
import { toBase } from '@/utils/to-base';

/**
 * What to put on the List for a recipe, or nothing when there is enough. The whole need and not only what is missing,
 * because a thing written by hand takes the place of what was at home.
 */
export function toBuy({ unit, pack_size }: Pick<ProductDTO, 'unit' | 'pack_size'>, need: number, atHome: number | null): Amount | undefined {
  // Rounded as in the shopping, because three thirds of a lemon are not exactly one.
  const rounded = (count: number) => Math.round(count * 100) / 100;
  if (atHome !== null && rounded(need - atHome) <= 0) return undefined;
  const needed = rounded(need);
  const packs = pack_size ? Math.ceil(needed / pack_size) : 0;
  if (unit === 'szt.') return { count: pack_size ? packs * pack_size : Math.ceil(needed), unit };
  if (pack_size) return { count: packs, unit: PACK, pack: tidy({ count: pack_size, unit }) };
  return tidy({ count: Math.ceil(needed), unit });
}

/** An amount of a recipe in the unit of the product. Empty when nobody knows how much a bunch of it is. */
export function useNeedInUnit(product: Pick<ProductDTO, 'unit' | 'conversions' | 'catalog_id'>, need?: Amount) {
  const conversions = useConversions(product);
  const { data: catalog } = useCatalog();
  if (!need) return undefined;
  const { count, unit } = inBase(need);
  return toBase({ amount: count, unit }, { unit: product.unit, conversions }, catalog?.miary ?? []) ?? undefined;
}
