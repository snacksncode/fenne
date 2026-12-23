import type { useAmounts } from '@/components/products/amounts';
import type { ListItemDTO, ListUnit, Quantity } from '@/data/list';
import type { ProductOption } from '@/data/products';

type Format = ReturnType<typeof useAmounts>['format'];

// Without it a number could end up on a different line than its unit.
export const together = (text: string) => text.replaceAll(' ', '\u00a0');

const SHOP_UNITS: ListUnit[] = ['g', 'kg', 'ml', 'l'];
/** What is taken from the shelf one by one. Spoons and cloves say nothing about how much to buy. */
const COUNTED = ['szt.', 'pęczek', 'główka', 'kostka', 'puszka', 'torebka', 'woreczek', 'laska', 'kulka'];

/** "Mleko 2 l" or "jajka 6" as a quantity of the list. Something weighed is counted in packs. */
export function writtenQuantity(product: ProductOption, { quantity, unit }: { quantity: number | null; unit: string | null }): Quantity | undefined {
  if (quantity === null) return;
  if (unit === 'dag') return { amount: quantity * 10, unit: 'g' };
  const shopUnit = SHOP_UNITS.find((one) => one === unit);
  if (shopUnit) return { amount: quantity, unit: shopUnit };
  if (unit !== null && !COUNTED.includes(unit)) return;
  const count = Math.ceil(quantity);
  return product.unit === 'szt.' ? { amount: count, unit: 'szt.' } : { packs: count };
}

/** Packs that stand on the shelves in shops: cream and yoghurt, milk, juice and water, then flour and sugar. */
export const PACK_SIZES: Record<ProductOption['unit'], number[]> = {
  g: [200, 250, 400, 500, 1000],
  ml: [200, 500, 1000, 1500],
  'szt.': [6, 10],
};

/** The size of one pack in the row, when it is known. */
export function packOf({ pack_size, unit, product }: ListItemDTO) {
  if (pack_size) return { size: pack_size, unit };
  return product.pack_size ? { size: product.pack_size, unit: product.unit } : null;
}

/** What has to be taken from the shelf: a number of things or an amount with its unit. */
function toTake(row: ListItemDTO, format: Format): number | string {
  const { amount, unit } = row;
  if (amount !== null) return unit === 'szt.' ? amount : format(amount, unit);
  const packs = row.packs ?? 1;
  const pack = packOf(row);
  if (!pack) return packs;
  if (pack.unit === 'szt.') return packs * pack.size;
  const size = format(pack.size, pack.unit);
  return packs > 1 ? `${packs} × ${size}` : size;
}

/** The value of a row: "2 × 500 g", "10 szt.", "ok. 240 g", "1 pęczek". Nothing for a single thing. */
export function rowQuantity(row: ListItemDTO, amounts: Pick<ReturnType<typeof useAmounts>, 'format' | 'estimate'>, pieces: string) {
  const taken = toTake(row, amounts.format);
  if (typeof taken === 'string') return together(taken);
  if (taken !== 1) return together(`${taken} ${pieces}`);
  const needed = Math.ceil(row.needed_amount ?? 0);
  const isMoreNeeded = needed > (row.unit === 'szt.' ? 1 : 0) || Object.keys(row.loose).length > 0;
  // One was chosen, so it is said only where the meals need another number.
  if (row.amount !== null || row.packs !== null) return isMoreNeeded ? together(`1 ${pieces}`) : '';
  // Nobody knows its pack, but the meals say how much of it they need.
  if (needed > 1 && row.unit === 'szt.') return together(`${needed} ${pieces}`);
  if (needed && row.unit !== 'szt.') return together(amounts.estimate(needed, { unit: row.unit, pack_size: null }));
  const inWords = (measure: string, count: number) => (measure !== 'szt.' ? amounts.format(count, measure) : count === 1 ? '' : `${count} ${pieces}`);
  return Object.entries(row.loose).map(([measure, count]) => together(inWords(measure, count))).filter(Boolean).join(', ');
}
