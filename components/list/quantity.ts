import type { useAmounts } from '@/components/products/amounts';
import type { ListItemDTO } from '@/data/list';

type Format = ReturnType<typeof useAmounts>['format'];

// Without it a number could end up on a different line than its unit.
export const together = (text: string) => text.replaceAll(' ', '\u00a0');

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

/** Next to the name on the list: "2 × 500 g", "× 10", "1 pęczek". Nothing for a single thing. */
export function quantityText(row: ListItemDTO, format: Format) {
  const taken = toTake(row, format);
  if (typeof taken === 'string') return together(taken);
  if (taken !== 1) return together(`× ${taken}`);
  return Object.entries(row.loose).map(([measure, count]) => together(format(count, measure))).join(', ');
}

/** The same as the only value of a row: "2 × 500 g", "10 szt.", "ok. 240 g". */
export function rowQuantity(row: ListItemDTO, amounts: Pick<ReturnType<typeof useAmounts>, 'format' | 'estimate'>, pieces: string) {
  const taken = toTake(row, amounts.format);
  if (typeof taken === 'string') return together(taken);
  if (taken !== 1) return together(`${taken} ${pieces}`);
  // Nobody knows its pack, but the meals say how much of it they need.
  const needed = Math.ceil(row.needed_amount ?? 0);
  if (row.unit === 'szt.') return needed > 1 ? together(`${needed} ${pieces}`) : quantityText(row, amounts.format);
  return needed ? together(amounts.estimate(needed, { unit: row.unit, pack_size: null })) : quantityText(row, amounts.format);
}

/** The same where it stands alone: "2 × 500 g", "10 sztuk". */
export function fullQuantityText(row: ListItemDTO, format: Format) {
  const taken = toTake(row, format);
  return together(typeof taken === 'string' ? taken : format(taken, 'szt.'));
}
