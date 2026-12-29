import { enough, useAmountWords } from '@/components/products/amounts';
import { SPICES } from '@/constants/aisles';
import type { ListUnit, Quantity } from '@/data/list';
import type { ProductOption } from '@/data/products';
import { PACK, tidy } from '@/lib/amount';
import { type Listed, rowAmount } from '@/lib/row-amount';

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

/** On the pill of a row: "2 × 500 g", "10 szt.", "240 g", "1 pęczek". A name alone is one to take from the shelf. Of spices, also those counted in pieces, that is a package. */
export function rowQuantity(row: Listed, { write }: Pick<ReturnType<typeof useAmountWords>, 'write'>) {
  const amount = rowAmount(row);
  if (amount) return write(amount);
  // Nobody knows its pack, but the meals say how much of it they need.
  const needed = enough(row.needed_amount ?? 0);
  if (needed > 0) return write(tidy({ count: needed, unit: row.unit }));
  const loose = Object.entries(row.loose).map(([unit, count]) => write({ count, unit })).join(', ');
  return loose || write({ count: 1, unit: row.product.unit === 'szt.' && row.product.aisle !== SPICES ? 'szt.' : PACK });
}

export function useRowQuantity() {
  const { write } = useAmountWords();
  return (row: Listed) => rowQuantity(row, { write });
}
