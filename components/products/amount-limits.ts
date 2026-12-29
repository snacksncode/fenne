import type { BaseUnit } from '@/data/products';
import { type Amount, inBase, PACK, stepped, tidy } from '@/lib/amount';

/** The least that can be bought or frozen. Kilograms and liters can also be written with a fraction. */
export const leastOf = (amount: Amount) => (!amount.pack && (amount.unit === 'kg' || amount.unit === 'l') ? 0.01 : stepped({ ...amount, count: 0 }, 1).count);

/** Nobody buys half of a package. */
export const inWholePacks = (amount: Amount): Amount => (amount.pack || amount.unit === PACK ? { ...amount, count: Math.max(1, Math.round(amount.count)) } : amount);

const MOST: Record<BaseUnit, number> = { g: 100_000, ml: 100_000, 'szt.': 1000 };
/** More is a slip of the finger, and it would not fit in a row. */
export function mostOf(amount: Amount) {
  const { count, unit } = inBase({ ...amount, count: 1 });
  const most = Math.floor((MOST[unit as BaseUnit] ?? MOST['szt.']) / count);
  // Packages are also things that are counted.
  return amount.pack ? Math.min(most, MOST['szt.']) : most;
}

/** What to begin with when nobody has said an amount: one package, or a round number. */
export const startOf = ({ unit, pack_size }: { unit: BaseUnit; pack_size: number | null }): Amount =>
  tidy({ count: pack_size ?? { g: 100, ml: 500, 'szt.': 1 }[unit], unit });
