/// <reference types="jest" />
import type { ShoppingLine } from '@/data/shopping-lines';
import type { NeedingMealDTO } from '@/data/shopping-math';
import type { Amount } from '@/lib/amount';
import { buyFrom, buyToChange, dishesOf, homeFrom, homeToChange, inGroups, isAsMuch, writeNeeded } from './amounts';

const write = ({ count, unit, pack }: Amount) => (pack ? `${count} × ${pack.count} ${pack.unit}` : `${count} ${unit}`);
const meal = (name: string, ...needed: [number | null, string | null][]) =>
  ({ name, category: 'dinner', needed: needed.map(([quantity, unit]) => ({ quantity, unit })) }) as unknown as NeedingMealDTO;
const product = (unit: string, pack_size: number | null = null) => ({ id: 1, unit, pack_size, aisle: 'inne', name: 'X' }) as ShoppingLine['product'];
const purchase = { unit: 'g' as const, packs: null, amount: null, pack_size: null, needed_amount: null, loose: {} };

it('writes how much each dish needs, once for a dish planned a few times', () => {
  const meals = [meal('Curry', [200, 'g']), meal('Zupa', [2, 'szt.'], [50, 'g']), meal('Curry ', [200, 'g']), meal('Placki', [null, 'do smaku'])];
  expect(dishesOf(meals, write).map(({ name, amount }) => [name, amount])).toEqual([
    ['Curry', '2 × 200 g'],
    ['Zupa', '2 szt. + 50 g'],
    ['Placki', ''],
  ]);
  expect(dishesOf([meal('Curry', [600, 'g']), meal('Curry', [0.9, 'kg'])], write)[0]!.amount).toBe('1.5 kg');
});

it('sums what the dishes need in their own measure, or in the one of the product', () => {
  const item = { needed: 30, product: product('g') };
  expect(writeNeeded({ ...item, meals: [meal('A', [2, 'ząbek']), meal('B', [1, 'ząbek'])] }, write)).toBe('3 ząbek');
  expect(writeNeeded({ ...item, meals: [meal('A', [2, 'ząbek']), meal('B', [20, 'g'])] }, write)).toBe('30 g');
  expect(writeNeeded({ ...item, needed: 0, meals: [meal('A', [null, 'do smaku'])] }, write)).toBe('');
});

it('changes what is at home in the unit of the product', () => {
  expect(homeToChange({ atHome: 1500, needed: 200, product: product('ml') })).toEqual({ count: 1.5, unit: 'l' });
  // "Some" is as much as the meals need.
  expect(homeToChange({ atHome: null, needed: 200, product: product('g') })).toEqual({ count: 200, unit: 'g' });
  expect(homeToChange({ atHome: null, needed: 0, product: product('g') })).toEqual({ count: 1, unit: 'op.' });
  expect(homeToChange({ atHome: 0, needed: 0, product: product('g') })).toEqual({ count: 0, unit: 'op.' });
  expect(homeFrom({ count: 1.5, unit: 'l' })).toBe(1500);
  expect(homeFrom({ count: 1, unit: 'op.' })).toBeNull();
  expect(homeFrom({ count: 0, unit: 'op.' })).toBe(0);
});

it('knows the same amount in another unit', () => {
  expect(isAsMuch({ count: 0.5, unit: 'kg' }, { count: 500, unit: 'g' })).toBe(true);
  expect(isAsMuch({ count: 2, unit: 'op.', pack: { count: 250, unit: 'g' } }, { count: 0.5, unit: 'kg' })).toBe(true);
  expect(isAsMuch({ count: 5, unit: 'szt.' }, { count: 5, unit: 'g' })).toBe(false);
});

it('buys by the package when its size is known', () => {
  const flour = { product: product('g', 500), buy: { ...purchase, packs: 1, pack_size: 500 } };
  expect(buyToChange(flour)).toEqual({ count: 500, unit: 'g' });
  expect(buyFrom(flour, { count: 550, unit: 'g' }, 1)).toEqual({ packs: 2 });
  expect(buyFrom(flour, { count: 450, unit: 'g' }, -1)).toEqual({ packs: 0 });
  // Written by hand it stays as it is.
  expect(buyFrom(flour, { count: 300, unit: 'g' })).toEqual({ amount: 300 });
  const two = { ...flour, buy: { ...flour.buy, packs: 2 } };
  expect(buyToChange(two)).toEqual({ count: 2, unit: 'op.', pack: { count: 500, unit: 'g' } });
  expect(buyFrom(two, { ...buyToChange(two), count: 3 }, 1)).toEqual({ packs: 3 });
  const eggs = { product: product('szt.', 10), buy: { ...purchase, unit: 'szt.' as const, packs: 1, pack_size: 10 } };
  expect(buyToChange(eggs)).toEqual({ count: 10, unit: 'szt.' });
  expect(buyFrom(eggs, { count: 11, unit: 'szt.' }, 1)).toEqual({ packs: 2 });
});

it('buys without a known package too', () => {
  const beef = { product: product('g'), buy: { ...purchase, needed_amount: 239.5 } };
  expect(buyToChange(beef)).toEqual({ count: 240, unit: 'g' });
  expect(buyFrom(beef, { count: 250, unit: 'g' }, 1)).toEqual({ amount: 250 });
  expect(buyToChange({ product: product('g'), buy: purchase })).toEqual({ count: 1, unit: 'op.' });
  expect(buyToChange({ product: product('szt.'), buy: null })).toEqual({ count: 0, unit: 'szt.' });
  expect(buyFrom({ product: product('g'), buy: null }, { count: 1, unit: 'op.' }, 1)).toEqual({ packs: 1 });
});

it('puts spices and what came later at the end, and what is not sure at the beginning', () => {
  const line = (name: string, group: string, aisle: string, isLate = false) => ({ group, isLate, product: { name, aisle } }) as ShoppingLine;
  const lines = [
    line('pieprz', 'buy', 'przyprawy'), line('sok', 'buy', 'napoje', true), line('mleko', 'buy', 'nabial'), line('chleb', 'buy', 'pieczywo'),
    line('mąka', 'have', 'suche'), line('sól', 'spices', 'przyprawy'), line('ser', 'review', 'nabial'),
    line('papier', 'reminder', 'chemia'),
  ];
  const { missing, reminded, atHome } = inGroups(lines, ['przyprawy', 'pieczywo', 'nabial', 'napoje', 'suche']);
  expect(missing.map(({ product: { name } }) => name)).toEqual(['chleb', 'mleko', 'pieprz', 'sok']);
  expect(reminded.map(({ product: { name } }) => name)).toEqual(['papier']);
  expect(atHome.map(({ product: { name } }) => name)).toEqual(['ser', 'sól', 'mąka']);
});
