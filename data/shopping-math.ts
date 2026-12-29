import { SPICES } from '@/constants/aisles';
import type { ListItemDTO } from '@/data/list';
import { listedAmount } from '@/data/list-rows';
import type { MealDTO } from '@/data/meals';
import type { BaseUnit, ProductOption } from '@/data/products';

/**
 * What the shopping looks like before the server counts it again. The arithmetic is that of the server's ShoppingMath,
 * and its answer always replaces what was counted here.
 */

/** A meal with the lines of its recipe that need the product, in the measures of the recipe. */
export type NeedingMealDTO = MealDTO & { needed: { quantity: number | null; unit: string | null }[] };

/** How much to take from the shelf, as in a row of the list. */
export type Purchase = Pick<ListItemDTO, 'unit' | 'packs' | 'amount' | 'pack_size' | 'needed_amount' | 'loose'>;

/** Where a thing stands on the screen: to buy for the meals, to buy because of its own reminder, or at home and to look at, a spice or surely there. */
type Group = 'buy' | 'reminder' | 'review' | 'spices' | 'have';

/** One product of the shopping, as the server sees it without the answers given on this phone. */
export type ShoppingItem = {
  product: ProductOption & { id: number };
  /** By the chosen meals, in the product's unit. */
  needed: number;
  meals: NeedingMealDTO[];
  group: Group;
  /** It came when the screen was already open, so it is the last one in its group. */
  isLate: boolean;
  /** No meal needs it now. `group` says only where the row stands, and it stays there. */
  isReminder: boolean;
  /** What is at home, fresh and frozen apart. Empty means "some, unknown". */
  parts: { frozen: boolean; amount: number | null; reminder: boolean }[];
  /** What is missing, with the answers that were sent. */
  missing: Purchase | null;
};

/** `at` is when it was given, so that something bought later still counts. */
export type ShoppingAnswer = { product_id: number; at: string; frozen: boolean } & (
  | { answer: 'have' | 'gone' }
  | { answer: 'set'; amount: number }
);

/** In packs, or in the product's unit. `extra` is bought although nothing is missing. */
export type BuyQuantity = ({ packs: number } | { amount: number }) & { extra?: true };

type Home = { fresh: number | null; frozen: number | null };

/** With the answers of a person. */
export function homeOf({ parts }: ShoppingItem, answers: ShoppingAnswer[]): Home {
  const amountIn = (frozen: boolean) => {
    const known = parts.find((part) => part.frozen === frozen);
    const answer = answers.find((given) => given.frozen === frozen);
    if (answer?.answer === 'set') return answer.amount;
    if (answer?.answer === 'gone') return 0;
    if (answer?.answer === 'have' && !known?.amount) return null;
    return known ? known.amount : 0;
  };
  return { fresh: amountIn(false), frozen: amountIn(true) };
}

/** Empty when nobody knows how much there is. */
export const totalOf = ({ fresh, frozen }: Home) => (fresh === null || frozen === null ? null : fresh + frozen);

/** What is still to be bought with so much at home. What already waits on the list does not come twice. */
export function countMissing(item: ShoppingItem, home: Home, row: ListItemDTO | undefined, isReminded: boolean): Purchase | null {
  const { product, needed, meals } = item;
  const { unit, pack_size } = product;
  const purchase = { unit, pack_size, packs: null, amount: null, needed_amount: null, loose: item.missing?.loose ?? {} };
  const total = totalOf(home);
  // A spice on the list is always enough.
  const listed = !row ? 0 : product.aisle === SPICES ? null : listedAmount(row);
  // Nobody knows what is left of something with a passed reminder, so the meals say how much to buy.
  const left = total === null && isReminded && !row ? 0 : total;
  const missing = left === null || listed === null ? 0 : Math.round((needed - left - listed) * 100) / 100;
  if (missing > 0) {
    if (pack_size) return { ...purchase, needed_amount: missing, packs: Math.ceil(missing / pack_size) };
    return { ...purchase, needed_amount: missing, amount: unit === 'szt.' ? Math.ceil(missing) : null };
  }
  if (row || !(isReminded || (meals.length > 0 && total === 0))) return null;
  return { ...purchase, packs: pack_size ? 1 : null };
}

/** How much of something that is not missing to buy, when a person wants it anyway. */
export function extraOf(item: ShoppingItem): BuyQuantity {
  const { packs, amount, needed_amount } = countMissing(item, { fresh: 0, frozen: 0 }, undefined, true) ?? {};
  if (packs) return { packs, extra: true };
  if (amount || needed_amount) return { amount: amount ?? Math.ceil(needed_amount!), extra: true };
  return item.product.unit === 'szt.' ? { amount: 1, extra: true } : { packs: 1, extra: true };
}

/** What a person says there is of both parts together. The fresh one is corrected first. Empty is "some". */
export function answersFor({ product, parts }: ShoppingItem, home: Home, total: number | null, at: string): ShoppingAnswer[] {
  const answer = (frozen: boolean, amount: number): ShoppingAnswer =>
    amount > 0 ? { product_id: product.id, at, frozen, answer: 'set', amount } : { product_id: product.id, at, frozen, answer: 'gone' };
  if (total === null) return [{ product_id: product.id, at, frozen: false, answer: 'have' }];
  const hasFrozen = parts.some(({ frozen }) => frozen);
  if (hasFrozen && parts.length === 1) return [answer(true, total)];
  const inFreezer = home.frozen ?? 0;
  const fresh = answer(false, Math.max(total - inFreezer, 0));
  if (!hasFrozen) return [fresh];
  return [fresh, answer(true, Math.min(total, inFreezer))];
}

export const emptyPurchase = (unit: BaseUnit, pack_size: number | null): Purchase => ({
  unit, pack_size, packs: null, amount: null, needed_amount: null, loose: {},
});
