import type { ProductDTO } from '@/data/products';

/** Counted from recipes, it can have a fraction that nobody has: 200 g of carrots are 1.7 of a piece. Halves and quarters stay. */
export function forEyes(amount: number, unit: ProductDTO['unit']) {
  if (unit !== 'szt.') return amount >= 10 ? Math.round(amount) : amount;
  const quarters = Math.round(amount * 4) / 4;
  if (Math.abs(amount - quarters) < 0.01) return quarters;
  return Math.max(0.5, Math.round(amount * 2) / 2);
}
