import type { ProductDTO } from '@/data/products';

/** What one touch of the plus adds: a piece, a tenth of a pack or 50 g. */
export const stepOf = ({ unit, pack_size }: Pick<ProductDTO, 'unit' | 'pack_size'>) =>
  unit === 'szt.' ? 1 : pack_size ? Math.max(Math.round(pack_size / 10), 1) : 50;

/** Counted from recipes, it can have a fraction that nobody wants to correct. */
export const wholeAmount = (amount: number | null, unit: ProductDTO['unit']) =>
  amount !== null && unit !== 'szt.' && amount >= 10 ? Math.round(amount) : amount;
