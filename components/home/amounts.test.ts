/// <reference types="jest" />
import type { ProductOption } from '@/data/products';
import { isTooMuch, writtenStock } from './amounts';

const butter: ProductOption = { id: 1, name: 'Masło', aisle: 'nabial-i-jajka', unit: 'g', pack_size: 200 };
const flour: ProductOption = { ...butter, name: 'Mąka', pack_size: null };
const eggs: ProductOption = { ...butter, name: 'Jajka', unit: 'szt.', pack_size: 10 };

it.each([
  ['masło', butter, null, null, { amount: 200, unit: 'g' }],
  ['pół kostki masła', butter, 0.5, 'kostka', { amount: 100, unit: 'g' }],
  ['20 dag masła', butter, 20, 'dag', { amount: 200, unit: 'g' }],
  ['2 łyżki masła', butter, 2, 'łyżka', null],
  ['mąka', flour, null, null, null],
  ['mąka 2', flour, 2, null, null],
  ['mąka 1,5 kg', flour, 1.5, 'kg', { amount: 1.5, unit: 'kg' }],
  ['jajka 4', eggs, 4, null, { amount: 4, unit: 'szt.' }],
])('counts "%s"', (_, product, quantity, unit, stock) => {
  expect(writtenStock(product, { quantity, unit })).toEqual(stock);
});

it.each([
  [butter, null], [butter, 'kg'], [butter, 'łyżka'], [flour, null], [eggs, null],
])('refuses a huge number of %j in %s', (product, unit) => {
  expect(isTooMuch(writtenStock(product, { quantity: 99999999999999, unit })!)).toBe(true);
});
