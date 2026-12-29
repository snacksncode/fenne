import { sortBy, unique } from 'remeda';
import { SPICES } from '@/constants/aisles';
import type { ShoppingLine } from '@/data/shopping-lines';
import type { BuyQuantity, NeedingMealDTO, ShoppingItem } from '@/data/shopping-math';
import { type Amount, inBase, PACK, tidy } from '@/lib/amount';
import { forEyes } from '@/lib/for-eyes';
import { rowAmount } from '@/lib/row-amount';

type Write = (amount: Amount) => string;
type Product = ShoppingItem['product'];

function sumOf(amounts: Amount[]): Amount | undefined {
  const all = amounts.map(inBase);
  const unit = all[0]?.unit;
  if (!unit || all.some((one) => one.unit !== unit)) return;
  return tidy({ count: Math.round(all.reduce((sum, { count }) => sum + count, 0) * 100) / 100, unit });
}

function writeAll(amounts: Amount[], write: Write) {
  const sum = sumOf(amounts);
  return sum ? write(sum) : amounts.map(write).join(' + ');
}

const amountsIn = ({ needed }: NeedingMealDTO) => needed.flatMap(({ quantity, unit }) => (quantity ? [tidy({ count: quantity, unit: unit ?? 'szt.' })] : []));

export function writeNeeded({ meals, needed, product }: Pick<ShoppingItem, 'meals' | 'needed' | 'product'>, write: Write) {
  const sum = sumOf(meals.flatMap(amountsIn));
  if (sum) return write(sum);
  return needed > 0 ? write(tidy({ count: forEyes(needed, product.unit), unit: product.unit })) : '';
}

export type Dish = { name: string; amount: string };

export function dishesOf(meals: NeedingMealDTO[], write: Write): Dish[] {
  return unique(meals.map(({ name }) => name.trim())).map((name) => {
    const same = meals.filter((meal) => meal.name.trim() === name);
    const each = same.map((meal) => writeAll(amountsIn(meal), write));
    const isEqual = each.every((one) => one === each[0]);
    const amount = same.length === 1 ? each[0]! : isEqual ? [same.length, '×', each[0]].filter(Boolean).join(' ') : writeAll(same.flatMap(amountsIn), write);
    return { name, amount };
  });
}

export function isAsMuch(one: Amount, other: Amount) {
  const [a, b] = [inBase(one), inBase(other)];
  return a.unit === b.unit && Math.abs(a.count - b.count) < (a.unit === 'g' || a.unit === 'ml' ? 1 : 0.01);
}

export const homeAmount = ({ atHome, product: { unit } }: Pick<ShoppingLine, 'atHome' | 'product'>): Amount | undefined =>
  atHome === null ? undefined : tidy({ count: forEyes(atHome, unit), unit });

export function homeToChange(line: Pick<ShoppingLine, 'atHome' | 'needed' | 'product'>): Amount {
  const { atHome, needed, product: { unit, pack_size } } = line;
  if (atHome) return homeAmount(line)!;
  if (atHome === 0) return { count: 0, unit: unit === 'szt.' || pack_size || needed > 0 ? unit : PACK };
  return needed > 0 ? tidy({ count: forEyes(needed, unit), unit }) : { count: 1, unit: PACK };
}

export function homeFrom(amount: Amount) {
  if (amount.unit === PACK) return amount.count > 0 ? null : 0;
  return Math.round(inBase(amount).count * 100) / 100;
}

function inPacks(count: number, size: number, unit: string): Amount {
  if (count === 0 || unit === 'szt.') return { count: count * size, unit };
  const pack = tidy({ count: size, unit });
  return count === 1 ? pack : { count, unit: PACK, pack };
}

const packOf = ({ buy, product }: { buy: ShoppingLine['buy']; product: Product }) => (buy?.unit === product.unit && buy.pack_size) || product.pack_size;

export function buyToChange({ buy, product }: Pick<ShoppingLine, 'buy' | 'product'>): Amount {
  const { unit } = product;
  const pack = packOf({ buy, product });
  if (!buy) return { count: 0, unit: pack || unit === 'szt.' ? unit : PACK };
  if (buy.packs !== null && pack) return inPacks(buy.packs, pack, unit);
  const amount = rowAmount({ ...buy, product });
  if (amount) return amount.pack ? inPacks(amount.count, inBase(amount.pack).count, inBase(amount.pack).unit) : amount;
  if (buy.needed_amount) return tidy({ count: Math.ceil(buy.needed_amount), unit: buy.unit });
  return { count: 1, unit: unit === 'szt.' ? unit : PACK };
}

export function buyFrom(line: Pick<ShoppingLine, 'buy' | 'product'>, next: Amount, by?: 1 | -1): BuyQuantity {
  if (next.pack || next.unit === PACK) return { packs: Math.ceil(next.count) };
  const pack = packOf(line);
  if (!pack || !by) return { amount: Math.round(inBase(next).count * 100) / 100 };
  const packs = inBase(buyToChange(line)).count / pack;
  return { packs: by > 0 ? Math.floor(packs + 0.001) + 1 : Math.max(0, Math.ceil(packs - 0.001) - 1) };
}

const ranks = { review: 0, spices: 1, have: 2, buy: 0, reminder: 0 };

export function inGroups(lines: ShoppingLine[], aisles: string[]) {
  const sorted = sortBy(
    lines,
    ({ isLate }) => isLate,
    ({ group }) => ranks[group],
    ({ product }) => product.aisle === SPICES,
    ({ product }) => aisles.indexOf(product.aisle),
  );
  return {
    missing: sorted.filter(({ group }) => group === 'buy'),
    reminded: sorted.filter(({ group }) => group === 'reminder'),
    atHome: sorted.filter(({ group }) => group !== 'buy' && group !== 'reminder'),
  };
}
