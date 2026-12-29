import { SPICES } from '@/constants/aisles';
import type { ListItemDTO } from '@/data/list';
import { listedAmount } from '@/data/list-rows';
import type { MealDTO } from '@/data/meals';
import type { BaseUnit, ProductOption } from '@/data/products';

export type NeedingMealDTO = MealDTO & { needed: { quantity: number | null; unit: string | null }[] };

export type Purchase = Pick<ListItemDTO, 'unit' | 'packs' | 'amount' | 'pack_size' | 'needed_amount' | 'loose'>;

type Group = 'buy' | 'reminder' | 'review' | 'spices' | 'have';

export type ShoppingItem = {
  product: ProductOption & { id: number };
  needed: number;
  meals: NeedingMealDTO[];
  group: Group;
  isLate: boolean;
  isReminder: boolean;
  parts: { frozen: boolean; amount: number | null; reminder: boolean }[];
  missing: Purchase | null;
};

export type ShoppingAnswer = { product_id: number; at: string; frozen: boolean } & (
  | { answer: 'have' | 'gone' }
  | { answer: 'set'; amount: number }
);

export type BuyQuantity = ({ packs: number } | { amount: number }) & { extra?: true };

type Home = { fresh: number | null; frozen: number | null };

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

export const totalOf = ({ fresh, frozen }: Home) => (fresh === null || frozen === null ? null : fresh + frozen);

export function countMissing(item: ShoppingItem, home: Home, row: ListItemDTO | undefined, isReminded: boolean): Purchase | null {
  const { product, needed, meals } = item;
  const { unit, pack_size } = product;
  const purchase = { unit, pack_size, packs: null, amount: null, needed_amount: null, loose: item.missing?.loose ?? {} };
  const total = totalOf(home);
  const listed = !row ? 0 : product.aisle === SPICES ? null : listedAmount(row);
  const left = total === null && isReminded && !row ? 0 : total;
  const missing = left === null || listed === null ? 0 : Math.round((needed - left - listed) * 100) / 100;
  if (missing > 0) {
    if (pack_size) return { ...purchase, needed_amount: missing, packs: Math.ceil(missing / pack_size) };
    return { ...purchase, needed_amount: missing, amount: unit === 'szt.' ? Math.ceil(missing) : null };
  }
  if (row || !(isReminded || (meals.length > 0 && total === 0))) return null;
  return { ...purchase, packs: pack_size ? 1 : null };
}

export function extraOf(item: ShoppingItem): BuyQuantity {
  const { packs, amount, needed_amount } = countMissing(item, { fresh: 0, frozen: 0 }, undefined, true) ?? {};
  if (packs) return { packs, extra: true };
  if (amount || needed_amount) return { amount: amount ?? Math.ceil(needed_amount!), extra: true };
  return item.product.unit === 'szt.' ? { amount: 1, extra: true } : { packs: 1, extra: true };
}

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
