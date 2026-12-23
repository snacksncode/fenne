import { writtenQuantity } from '@/components/list/quantity';
import type { StockUnit } from '@/data/home';
import type { ProductDTO, ProductOption } from '@/data/products';

/** What one touch of the plus adds: a piece, a tenth of a pack or 50 g. */
export const stepOf = ({ unit, pack_size }: Pick<ProductDTO, 'unit' | 'pack_size'>) =>
  unit === 'szt.' ? 1 : pack_size ? Math.max(Math.round(pack_size / 10), 1) : 50;

/** Counted from recipes, it can have a fraction that nobody wants to correct. */
export const wholeAmount = (amount: number | null, unit: ProductDTO['unit']) =>
  amount !== null && unit !== 'szt.' && amount >= 10 ? Math.round(amount) : amount;

/** More is a slip of the finger, and it would not fit in a row. */
export const MOST = { g: 100_000, ml: 100_000, 'szt.': 1000 } as const satisfies Record<ProductDTO['unit'], number>;

type Written = { amount: number; unit: StockUnit };

const inBase = ({ amount, unit }: Written) =>
  unit === 'kg' ? { amount: amount * 1000, unit: 'g' as const } : unit === 'l' ? { amount: amount * 1000, unit: 'ml' as const } : { amount, unit };

export function isTooMuch(written: Written) {
  const { amount, unit } = inBase(written);
  return amount > MOST[unit];
}

export const unitOf = (written: Written) => inBase(written).unit;

/**
 * "Jajka 4" or "mleko 2 l" as what there is at home. The name alone is a pack or a piece. Empty is "some": the pack is
 * unknown, or it was written in spoons.
 */
export function writtenStock(product: ProductOption, written: { quantity: number | null; unit: string | null }): Written | null {
  const { unit, pack_size } = product;
  const { quantity } = written;
  if (quantity === null) return pack_size ? { amount: pack_size, unit } : unit === 'szt.' ? { amount: 1, unit } : null;
  if (!quantity) return null;
  const bought = writtenQuantity(product, written);
  // Also what cannot be counted has a limit, so it is given back to be refused.
  const some = quantity > MOST['szt.'] ? { amount: quantity, unit: 'szt.' as const } : null;
  if (!bought) return some;
  if ('amount' in bought && bought.unit !== 'szt.') return bought;
  // From a shop only whole ones come, but at home there can be half of one.
  if (unit === 'szt.') return { amount: quantity, unit };
  return pack_size ? { amount: quantity * pack_size, unit } : some;
}
