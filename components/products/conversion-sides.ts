import { forEyes } from '@/lib/for-eyes';
import type { ConversionDTO } from '@/data/products';
import type { Amount } from '@/lib/amount';

/** How a conversion is read and corrected: what is known on the left and how much it is on the right. A piece is known and its weight is not, so "50 g is 1 piece" is read as "1 piece is 50 g". */
export function sidesOf({ ile, miara, na, baza }: ConversionDTO): { of: Amount; amount: Amount; correct: (count: number) => ConversionDTO } {
  if (baza === 'szt.' && (miara === 'g' || miara === 'ml')) {
    return { of: { count: 1, unit: baza }, amount: { count: forEyes(ile / na, miara), unit: miara }, correct: (count) => ({ ile: count, miara, na: 1, baza }) };
  }
  return { of: { count: ile, unit: miara }, amount: { count: na, unit: baza }, correct: (count) => ({ ile, miara, na: count, baza }) };
}
