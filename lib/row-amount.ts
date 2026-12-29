import { SPICES } from '@/constants/aisles';
import type { ListItemDTO } from '@/data/list';
import { packsNeeded } from '@/data/list-rows';
import { type Amount, enough, inBase, listAmount, PACK, tidy } from '@/lib/amount';

export function packOf({ pack_size, unit, product }: Pick<ListItemDTO, 'pack_size' | 'unit' | 'product'>) {
  if (pack_size) return { size: pack_size, unit };
  return product.pack_size ? { size: product.pack_size, unit: product.unit } : null;
}

export type Listed = Pick<ListItemDTO, 'product' | 'unit' | 'amount' | 'packs' | 'pack_size' | 'needed_amount' | 'loose'>;

export function rowAmount(row: Omit<Listed, 'loose'>): Amount | undefined {
  const pack = packOf(row);
  if (row.amount !== null || !pack) return listAmount(row);
  const packs = row.packs ?? packsNeeded(row) ?? (row.needed_amount ? null : 1);
  return listAmount({ amount: null, packs, pack_size: pack.size, unit: pack.unit });
}

export function shelfAmount(row: Listed): Amount | undefined {
  const amount = rowAmount(row);
  if (amount) return amount;
  const needed = enough(row.needed_amount ?? 0);
  if (needed > 0) return tidy({ count: needed, unit: row.unit });
  if (Object.keys(row.loose).length > 0) return;
  return { count: 1, unit: row.product.unit === 'szt.' && row.product.aisle !== SPICES ? 'szt.' : PACK };
}

export function rowWith<Row extends Listed>(row: Row, amount: Amount | undefined): Row {
  if (!amount) return row;
  if (amount.pack || amount.unit === PACK) return { ...row, amount: null, packs: amount.count };
  const { count, unit } = inBase(amount);
  return { ...row, amount: count, unit, packs: null };
}

export function packsOfSize(row: Listed, { count, unit }: { count: number; unit: string }) {
  const isCounted = row.packs === null || row.packs === packsNeeded(row);
  const wanted = row.amount ?? (isCounted ? row.needed_amount : null);
  return wanted && row.unit === unit ? Math.ceil(wanted / count) : (row.packs ?? 1);
}
