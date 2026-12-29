import { inWholePacks, leastOf, mostOf, startOf } from '@/components/products/amount-limits';
import { PACK } from '@/lib/amount';

test('the least is one step, and less only where a fraction can be written', () => {
  expect(leastOf({ count: 300, unit: 'g' })).toBe(10);
  expect(leastOf({ count: 2, unit: 'szt.' })).toBe(1);
  expect(leastOf({ count: 1.5, unit: 'kg' })).toBe(0.01);
  expect(leastOf({ count: 2, unit: 'kg', pack: { count: 1, unit: 'kg' } })).toBe(1);
});

test('the most is the same in every unit', () => {
  expect(mostOf({ count: 1, unit: 'g' })).toBe(1000 * mostOf({ count: 1, unit: 'kg' }));
  expect(mostOf({ count: 1, unit: 'g' })).toBe(500 * mostOf({ count: 1, unit: PACK, pack: { count: 500, unit: 'g' } }));
});

test('there are never more packages than other things that are counted', () => {
  expect(mostOf({ count: 1, unit: PACK, pack: { count: 50, unit: 'g' } })).toBe(1000);
  expect(mostOf({ count: 1, unit: 'g' })).toBe(100_000);
});

test('packages are whole and there is at least one, other amounts stay as they are', () => {
  expect(inWholePacks({ count: 1.6, unit: PACK }).count).toBe(2);
  expect(inWholePacks({ count: 0.2, unit: PACK }).count).toBe(1);
  expect(inWholePacks({ count: 1.6, unit: 'kg' }).count).toBe(1.6);
});

test('it begins with one package, or with a round number', () => {
  expect(startOf({ unit: 'g', pack_size: 250 })).toEqual({ count: 250, unit: 'g' });
  expect(startOf({ unit: 'ml', pack_size: null })).toEqual({ count: 500, unit: 'ml' });
  expect(startOf({ unit: 'szt.', pack_size: null })).toEqual({ count: 1, unit: 'szt.' });
});
