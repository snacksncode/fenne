import { type ProductDTO, useCatalog, useConversions } from '@/data/products';
import { type Amount, inBase, PACK, tidy } from '@/lib/amount';
import { toBase } from '@/utils/to-base';

export function toBuy({ unit, pack_size }: Pick<ProductDTO, 'unit' | 'pack_size'>, need: number, atHome: number | null): Amount | undefined {
  const rounded = (count: number) => Math.round(count * 100) / 100;
  if (atHome !== null && rounded(need - atHome) <= 0) return undefined;
  const needed = rounded(need);
  const packs = pack_size ? Math.ceil(needed / pack_size) : 0;
  if (unit === 'szt.') return { count: pack_size ? packs * pack_size : Math.ceil(needed), unit };
  if (pack_size) return { count: packs, unit: PACK, pack: tidy({ count: pack_size, unit }) };
  return tidy({ count: Math.ceil(needed), unit });
}

export function useNeedInUnit(product: Pick<ProductDTO, 'unit' | 'conversions' | 'catalog_id'>, need?: Amount) {
  const conversions = useConversions(product);
  const { data: catalog } = useCatalog();
  if (!need) return undefined;
  const { count, unit } = inBase(need);
  return toBase({ amount: count, unit }, { unit: product.unit, conversions }, catalog?.miary ?? []) ?? undefined;
}
