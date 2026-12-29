/// <reference types="jest" />
import type { ProductOption } from '@/data/products';
import type { Amount } from '@/lib/amount';
import { amountInText, toListQuantity, toStock, usualAmount, writtenAmount } from './amounts';

const product = (unit: ProductOption['unit'], pack_size: number | null = null): ProductOption => ({ id: 1, name: 'X', aisle: 'inne', unit, pack_size });
const milk = product('ml', 1000);
const eggs = product('szt.', 10);
const butter = product('g');
const read = (quantity: number | null, unit: string | null = null) => ({ quantity, unit });

it.each([
  [milk, { count: 1, unit: 'op.', pack: { count: 1, unit: 'l' } }],
  [eggs, { count: 10, unit: 'szt.' }],
  [product('szt.'), { count: 1, unit: 'szt.' }],
  [butter, { count: 1, unit: 'op.' }],
])('takes the name alone as one package or one piece', (one, amount) => {
  expect(usualAmount(one)).toEqual(amount);
});

it('reads what was written for the List, only as it can be bought', () => {
  expect(writtenAmount(milk, read(null), 'list')).toBeUndefined();
  expect(writtenAmount(milk, read(2), 'list')).toEqual({ count: 2, unit: 'op.', pack: { count: 1, unit: 'l' } });
  expect(writtenAmount(milk, read(2, 'l'), 'list')).toEqual({ count: 2, unit: 'l' });
  expect(writtenAmount(butter, read(20, 'dag'), 'list')).toEqual({ count: 200, unit: 'g' });
  expect(writtenAmount(eggs, read(4.5), 'list')).toEqual({ count: 5, unit: 'szt.' });
  expect(writtenAmount(milk, read(2, 'łyżka'), 'list')).toBeUndefined();
});

it('reads what there is at home, also a half of a package and "some"', () => {
  expect(writtenAmount(milk, read(0.5), 'home')).toEqual({ count: 0.5, unit: 'op.', pack: { count: 1, unit: 'l' } });
  expect(writtenAmount(eggs, read(4.5), 'home')).toEqual({ count: 4.5, unit: 'szt.' });
  expect(writtenAmount(milk, read(2, 'łyżka'), 'home')).toEqual({ count: 1, unit: 'op.' });
  expect(writtenAmount(butter, read(3), 'home')).toEqual({ count: 1, unit: 'op.' });
});

it('sends the usual packages without their size', () => {
  expect(toListQuantity({ count: 2, unit: 'op.', pack: { count: 1, unit: 'l' } }, milk)).toEqual({ packs: 2 });
  expect(toListQuantity({ count: 2, unit: 'op.', pack: { count: 500, unit: 'ml' } }, milk)).toEqual({ packs: 2, pack_size: 500, unit: 'ml' });
  expect(toListQuantity({ count: 3, unit: 'op.' }, butter)).toEqual({ packs: 3 });
  expect(toListQuantity({ count: 1.5, unit: 'kg' }, butter)).toEqual({ amount: 1.5, unit: 'kg' });
});

it('sends an amount to the home, or nothing for "some"', () => {
  expect(toStock({ count: 2, unit: 'op.', pack: { count: 1, unit: 'l' } })).toEqual({ amount: 2000, unit: 'ml' });
  expect(toStock({ count: 4, unit: 'szt.' })).toEqual({ amount: 4, unit: 'szt.' });
  expect(toStock({ count: 1, unit: 'op.' })).toBeUndefined();
});

it('puts the amount after the name so that it can be read back', () => {
  const write = ({ count, unit }: Amount) => `${count} ${unit}`;
  expect(amountInText({ count: 0.5, unit: 'op.', pack: { count: 1, unit: 'l' } }, write)).toBe('0.5');
  expect(amountInText({ count: 250, unit: 'g' }, write)).toBe('250 g');
});
