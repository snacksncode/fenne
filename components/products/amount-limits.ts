import type { BaseUnit } from '@/data/products';
import { type Amount, inBase, PACK, stepped, tidy } from '@/lib/amount';

export const leastOf = (amount: Amount) => (!amount.pack && (amount.unit === 'kg' || amount.unit === 'l') ? 0.01 : stepped({ ...amount, count: 0 }, 1).count);

export const inWholePacks = (amount: Amount): Amount => (amount.pack || amount.unit === PACK ? { ...amount, count: Math.max(1, Math.round(amount.count)) } : amount);

const MOST: Record<BaseUnit, number> = { g: 100_000, ml: 100_000, 'szt.': 1000 };
export function mostOf(amount: Amount) {
  const { count, unit } = inBase({ ...amount, count: 1 });
  const most = Math.floor((MOST[unit as BaseUnit] ?? MOST['szt.']) / count);
  return amount.pack ? Math.min(most, MOST['szt.']) : most;
}

export const startOf = ({ unit, pack_size }: { unit: BaseUnit; pack_size: number | null }): Amount =>
  tidy({ count: pack_size ?? { g: 100, ml: 500, 'szt.': 1 }[unit], unit });
