/// <reference types="jest" />
import type { ListItemDTO } from '@/data/list';
import { checkRow } from '@/data/list-rows';
import { rowQuantity, writtenQuantity } from './quantity';

const format = (quantity: number | null, unit: string | null) => `${quantity} ${unit}`;
const estimate = (amount: number, { unit }: { unit: string }) => `ok. ${amount} ${unit}`;
const row = (values: Partial<ListItemDTO>, pack_size: number | null = null, unit: 'g' | 'szt.' = 'g') =>
  ({ product: { unit, pack_size }, unit, amount: null, packs: null, pack_size: null, loose: {}, ...values }) as ListItemDTO;

it.each([
  ['nothing for one thing without a known pack', row({}), ''],
  ['two of them', row({ packs: 2 }), '2 szt.'],
  ['one usual pack', row({ packs: 1 }, 500), '500 g'],
  ['a pack only for this time', row({ packs: 2, pack_size: 250 }, 500), '2 × 250 g'],
  ['a pack of eggs', row({ packs: 1 }, 10, 'szt.'), '10 szt.'],
  ['pieces', row({ amount: 6, unit: 'szt.' }, null, 'szt.'), '6 szt.'],
  ['weight', row({ amount: 300 }), '300 g'],
  ['a measure that cannot be weighed', row({ loose: { pęczek: 1 } }), '1 pęczek'],
  ['what the meals need, when nobody knows the pack', row({ needed_amount: 33.4 }), 'ok. 34 g'],
  ['one that was chosen, though the meals need three', row({ amount: 1, needed_amount: 3, unit: 'szt.' }, null, 'szt.'), '1 szt.'],
  ['one pack that was chosen, though nobody knows its size', row({ packs: 1, needed_amount: 240 }), '1 szt.'],
  ['nothing for the only one that is needed', row({ amount: 1, needed_amount: 0.5, unit: 'szt.' }, null, 'szt.'), ''],
  ['three cloves of garlic from the meals', row({ needed_amount: 3, unit: 'szt.' }, null, 'szt.'), '3 szt.'],
  ['no half of an onion', row({ needed_amount: 0.5, unit: 'szt.' }, null, 'szt.'), ''],
])('gives a row %s', (_, item, value) => {
  expect(rowQuantity(item, { format, estimate } as never, 'szt.').replaceAll('\u00a0', ' ')).toBe(value);
});

it('says after buying a part how much of it was bought', () => {
  const onions = { ...row({ amount: 2, needed_amount: 2, unit: 'szt.' }, null, 'szt.'), id: 'a', checked_at: null };
  const rows = checkRow([onions], { id: 'a', checked: true, at: '2026-12-23', bought: { amount: 1 }, rest_id: 'b' });
  expect(rows.map((one) => rowQuantity(one, { format, estimate } as never, 'szt.').replaceAll(' ', ' '))).toEqual(['1 szt.', '']);
});

it.each([
  ['g', 2, 'l', { amount: 2, unit: 'l' }],
  ['g', 20, 'dag', { amount: 200, unit: 'g' }],
  ['g', 2, null, { packs: 2 }],
  ['g', 1.5, 'puszka', { packs: 2 }],
  ['szt.', 6, null, { amount: 6, unit: 'szt.' }],
  ['szt.', 1, 'pęczek', { amount: 1, unit: 'szt.' }],
  ['g', 2, 'łyżka', undefined],
  ['g', null, null, undefined],
])('writes on the list a product in %s: %s %s', (unit, quantity, written, expected) => {
  expect(writtenQuantity({ unit } as never, { quantity, unit: written })).toEqual(expected);
});
