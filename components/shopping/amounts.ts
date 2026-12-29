import { sortBy, unique } from 'remeda';
import { SPICES } from '@/constants/aisles';
import type { ShoppingLine } from '@/data/shopping-lines';
import type { BuyQuantity, NeedingMealDTO, ShoppingItem } from '@/data/shopping-math';
import { type Amount, inBase, PACK, tidy } from '@/lib/amount';
import { forEyes } from '@/lib/for-eyes';
import { rowAmount } from '@/lib/row-amount';

type Write = (amount: Amount) => string;
type Product = ShoppingItem['product'];

/** Only when all are in the same measure. */
function sumOf(amounts: Amount[]): Amount | undefined {
  const all = amounts.map(inBase);
  const unit = all[0]?.unit;
  if (!unit || all.some((one) => one.unit !== unit)) return;
  return tidy({ count: Math.round(all.reduce((sum, { count }) => sum + count, 0) * 100) / 100, unit });
}

/** "1 kg" or, in different measures, "200 g + 2 łyżki". Empty when the recipes do not say it. */
function writeAll(amounts: Amount[], write: Write) {
  const sum = sumOf(amounts);
  return sum ? write(sum) : amounts.map(write).join(' + ');
}

const amountsIn = ({ needed }: NeedingMealDTO) => needed.flatMap(({ quantity, unit }) => (quantity ? [tidy({ count: quantity, unit: unit ?? 'szt.' })] : []));

/** What all chosen meals need together, in the measure of the recipes, so that three cloves do not become a part of a bulb. */
export function writeNeeded({ meals, needed, product }: Pick<ShoppingItem, 'meals' | 'needed' | 'product'>, write: Write) {
  const sum = sumOf(meals.flatMap(amountsIn));
  if (sum) return write(sum);
  return needed > 0 ? write(tidy({ count: forEyes(needed, product.unit), unit: product.unit })) : '';
}

export type Dish = { name: string; amount: string };

/** One for each dish, also when it is planned a few times: "3 × 2 szt.", or the sum when the amounts differ. */
export function dishesOf(meals: NeedingMealDTO[], write: Write): Dish[] {
  return unique(meals.map(({ name }) => name.trim())).map((name) => {
    const same = meals.filter((meal) => meal.name.trim() === name);
    const each = same.map((meal) => writeAll(amountsIn(meal), write));
    const isEqual = each.every((one) => one === each[0]);
    const amount = same.length === 1 ? each[0]! : isEqual ? [same.length, '×', each[0]].filter(Boolean).join(' ') : writeAll(same.flatMap(amountsIn), write);
    return { name, amount };
  });
}

/** In other units, or rounded to whole grams. */
export function isAsMuch(one: Amount, other: Amount) {
  const [a, b] = [inBase(one), inBase(other)];
  return a.unit === b.unit && Math.abs(a.count - b.count) < (a.unit === 'g' || a.unit === 'ml' ? 1 : 0.01);
}

/** What is at home. Empty when nobody knows it. */
export const homeAmount = ({ atHome, product: { unit } }: Pick<ShoppingLine, 'atHome' | 'product'>): Amount | undefined =>
  atHome === null ? undefined : tidy({ count: forEyes(atHome, unit), unit });

/** To begin with. "Some" is as much as the meals need, or one package. */
export function homeToChange(line: Pick<ShoppingLine, 'atHome' | 'needed' | 'product'>): Amount {
  const { atHome, needed, product: { unit, pack_size } } = line;
  if (atHome) return homeAmount(line)!;
  if (atHome === 0) return { count: 0, unit: unit === 'szt.' || pack_size || needed > 0 ? unit : PACK };
  return needed > 0 ? tidy({ count: forEyes(needed, unit), unit }) : { count: 1, unit: PACK };
}

/** In the product's unit. Empty is "some": a package that nobody knows. */
export function homeFrom(amount: Amount) {
  if (amount.unit === PACK) return amount.count > 0 ? null : 0;
  return Math.round(inBase(amount).count * 100) / 100;
}

/** So many packages, written the shortest way. */
function inPacks(count: number, size: number, unit: string): Amount {
  if (count === 0 || unit === 'szt.') return { count: count * size, unit };
  const pack = tidy({ count: size, unit });
  return count === 1 ? pack : { count, unit: PACK, pack };
}

const packOf = ({ buy, product }: { buy: ShoppingLine['buy']; product: Product }) => (buy?.unit === product.unit && buy.pack_size) || product.pack_size;

/** What will be bought, for the stepper. */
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

/** One touch of the plus is one more package, when its size is known. A written number stays as it is. */
export function buyFrom(line: Pick<ShoppingLine, 'buy' | 'product'>, next: Amount, by?: 1 | -1): BuyQuantity {
  if (next.pack || next.unit === PACK) return { packs: Math.ceil(next.count) };
  const pack = packOf(line);
  if (!pack || !by) return { amount: Math.round(inBase(next).count * 100) / 100 };
  const packs = inBase(buyToChange(line)).count / pack;
  return { packs: by > 0 ? Math.floor(packs + 0.001) + 1 : Math.max(0, Math.ceil(packs - 0.001) - 1) };
}

const ranks = { review: 0, spices: 1, have: 2, buy: 0, reminder: 0 };

/**
 * All groups, in the order of the shop. What only has a reminder is apart from what the meals need. At home first comes what nobody is sure about. There are many spices and all of
 * them are small, so they do not stand between the other things. What came later is the last.
 */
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
