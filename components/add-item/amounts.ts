import { writtenQuantity } from '@/components/list/quantity';
import { numberText } from '@/lib/amount';
import type { ListUnit, Quantity } from '@/data/list';
import type { ProductOption } from '@/data/products';
import { type Amount, inBase, PACK, tidy, toQuantity } from '@/lib/amount';

export type Where = 'list' | 'home';
type Counted = Pick<ProductOption, 'unit' | 'pack_size'>;

const packOf = ({ unit, pack_size }: Counted) => (pack_size ? tidy({ count: pack_size, unit }) : undefined);

export function usualAmount(product: Counted): Amount {
  if (product.unit === 'szt.') return { count: product.pack_size ?? 1, unit: product.unit };
  return { count: 1, unit: PACK, pack: packOf(product) };
}

export function writtenAmount(product: ProductOption, read: { quantity: number | null; unit: string | null }, where: Where): Amount | undefined {
  if (read.quantity === null) return;
  const quantity = writtenQuantity(product, read);
  const isHome = where === 'home';
  if (!quantity) return isHome ? { count: 1, unit: PACK } : undefined;
  if ('amount' in quantity) return quantity.unit === 'szt.' ? { count: isHome ? read.quantity : quantity.amount, unit: 'szt.' } : tidy({ count: quantity.amount, unit: quantity.unit });
  const pack = packOf(product);
  if (isHome) return { count: pack ? read.quantity : 1, unit: PACK, pack };
  return { count: quantity.packs!, unit: PACK, pack };
}

export const amountInText = (amount: Amount, write: (amount: Amount) => string) =>
  amount.unit === PACK ? numberText(amount.count) : write(amount).replaceAll(' ', ' ');

export const asBought = (amount: Amount): Amount => (amount.unit === PACK ? { ...amount, count: Math.ceil(amount.count) } : amount);

export function toListQuantity(amount: Amount, { unit, pack_size }: Counted): Quantity {
  const whole = asBought(amount);
  const pack = whole.pack && inBase(whole.pack);
  return pack?.count === pack_size && pack?.unit === unit ? { packs: whole.count } : toQuantity(whole);
}

export function toStock(amount: Amount): { amount: number; unit: ListUnit } | undefined {
  if (amount.unit === PACK && !amount.pack) return;
  const { count, unit } = inBase(amount);
  return { amount: Math.round(count * 1000) / 1000, unit: unit as ListUnit };
}
