/// <reference types="jest" />
import type { BaseUnit, CatalogDTO } from '@/data/products';
import { toBase } from './to-base';

const measures = [
  { id: 'g' }, { id: 'ml' }, { id: 'kg', g: 1000 }, { id: 'łyżka', ml: 15 }, { id: 'szklanka', ml: 250 },
  { id: 'szt.' }, { id: 'pęczek' },
] as CatalogDTO['miary'];
type Equation = [ile: number, miara: string, na: number, baza: BaseUnit];
const base = (amount: number | null, unit: string | null, productUnit: BaseUnit, ...equations: Equation[]) =>
  toBase(
    { amount, unit },
    { unit: productUnit, conversions: equations.map(([ile, miara, na, baza]) => ({ ile, miara, na, baza })) },
    measures
  );

// The same cases as in the server's units_test.rb.
it.each([
  ['its own unit', base(80, 'g', 'g'), 80],
  ['kilos', base(1.5, 'kg', 'g'), 1500],
  ['spoons of a liquid', base(2, 'łyżka', 'ml'), 30],
  ['cups of flour', base(2, 'szklanka', 'g', [1, 'szklanka', 120, 'g']), 240],
  ['the correction before the catalogue', base(2, 'łyżka', 'g', [1, 'łyżka', 15, 'g'], [1, 'łyżka', 13.8, 'g']), 30],
  ['a correction of a fixed measure', base(2, 'szklanka', 'ml', [1, 'szklanka', 200, 'ml']), 400],
  ['grams of something counted in pieces', base(0.5, 'kg', 'szt.', [1, 'szt.', 250, 'g']), 2],
  ['a spoon, knowing a glass', base(1, 'łyżka', 'g', [1, 'szklanka', 200, 'g']), 12],
  ['cups through pieces', base(1, 'szklanka', 'g', [110, 'g', 1, 'szt.'], [1, 'szklanka', 1.5, 'szt.']), 165],
  ['a bunch that nobody weighed', base(1, 'pęczek', 'g'), null],
  ['nothing of a bunch that nobody weighed', base(0, 'pęczek', 'g'), 0],
  ['no amount', base(null, 'g', 'g'), null],
  ['no unit', base(2, null, 'g'), null],
])('converts %s', (_, found, expected) => {
  if (expected === null) expect(found).toBeNull();
  else expect(found).toBeCloseTo(expected);
});
