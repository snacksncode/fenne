import { forEyes } from '@/lib/for-eyes';
import type { ConversionDTO } from '@/data/products';
import type { Amount } from '@/lib/amount';

export function sidesOf({ ile, miara, na, baza }: ConversionDTO): { of: Amount; amount: Amount; correct: (count: number) => ConversionDTO } {
  if (baza === 'szt.' && (miara === 'g' || miara === 'ml')) {
    return { of: { count: 1, unit: baza }, amount: { count: forEyes(ile / na, miara), unit: miara }, correct: (count) => ({ ile: count, miara, na: 1, baza }) };
  }
  return { of: { count: ile, unit: miara }, amount: { count: na, unit: baza }, correct: (count) => ({ ile, miara, na: count, baza }) };
}
