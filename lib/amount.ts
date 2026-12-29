import type { ListItemDTO, ListUnit, Quantity } from '@/data/list';
import type { BaseUnit } from '@/data/products';

/** What a stepper and a pill show. `pack` is the size of one package, so 4 with a pack of 250 g is "4 × 250 g". */
export type Amount = { count: number; unit: string; pack?: { count: number; unit: string } };

/** Packages of an unknown size. */
export const PACK = 'op.';

/** Up to a whole number, but not because of a rounding error. */
export const enough = (amount: number) => Math.ceil(amount - 0.01);

/** 1500 g is 1.5 kg. */
export const tidy = ({ count, unit }: { count: number; unit: string }): Amount =>
  unit === 'g' && count >= 1000 ? { count: count / 1000, unit: 'kg' } : unit === 'ml' && count >= 1000 ? { count: count / 1000, unit: 'l' } : { count, unit };

/** Back to g and ml. */
export const inBase = ({ count, unit, pack }: Amount): { count: number; unit: string } => {
  if (pack) {
    const one = inBase(pack);
    return { count: count * one.count, unit: one.unit };
  }
  return unit === 'kg' ? { count: count * 1000, unit: 'g' } : unit === 'l' ? { count: count * 1000, unit: 'ml' } : { count, unit };
};

const inHalves = ['łyżka', 'łyżeczka', 'garść', 'szklanka', 'pęczek', 'szczypta'];
/** One touch of the plus. */
function stepOf({ count, unit, pack }: Amount): number {
  if (pack) return 1;
  if (unit === 'g' || unit === 'ml') return count >= 100 ? 50 : 10;
  if (unit === 'kg' || unit === 'l') return 0.5;
  return inHalves.includes(unit) ? 0.5 : 1;
}

/** The next amount, on the grid of the step and never below zero. */
export function stepped(amount: Amount, by: 1 | -1): Amount {
  const isSmall = !amount.pack && (amount.unit === 'g' || amount.unit === 'ml') && amount.count <= 100;
  const step = by < 0 && isSmall ? 10 : stepOf(amount);
  const grid = by > 0 ? Math.floor(amount.count / step + 1e-6) + 1 : Math.ceil(amount.count / step - 1e-6) - 1;
  return { ...amount, count: Math.max(0, Math.round(grid * step * 100) / 100) };
}

/** Of a product at home or a counted need. Empty when nobody knows it. */
export const amountOf = (amount: number | null, unit: BaseUnit): Amount | undefined => (amount === null ? undefined : tidy({ count: amount, unit }));

/** How much a row of the list says to buy. Empty is the name alone. */
export function listAmount({ amount, packs, pack_size, unit }: Pick<ListItemDTO, 'amount' | 'packs' | 'pack_size' | 'unit'>): Amount | undefined {
  if (amount !== null) return tidy({ count: amount, unit });
  if (packs === null) return undefined;
  if (!pack_size) return { count: packs, unit: PACK };
  return unit === 'szt.' ? { count: packs * pack_size, unit } : { count: packs, unit: PACK, pack: tidy({ count: pack_size, unit }) };
}

/** The other way round, for a change of a row. */
export function toQuantity({ count, unit, pack }: Amount): Quantity {
  if (pack) return { packs: count, pack_size: inBase(pack).count, unit: inBase(pack).unit as ListUnit };
  if (unit === PACK) return { packs: count };
  return { amount: count, unit: unit as ListUnit };
}

/** With a dot in every language: "1.5". */
export const numberText = (value: number) => String(Math.round(value * 100) / 100);
