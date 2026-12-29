/// <reference types="jest" />
import type { ListItemDTO } from '@/data/list';
import { checkRow } from '@/data/list-rows';
import type { Amount } from '@/lib/amount';
import { rowQuantity, writtenQuantity } from './quantity';

const write = ({ count, unit, pack }: Amount) =>
  !pack ? `${count} ${unit}` : count === 1 ? `${pack.count} ${pack.unit}` : `${count} × ${pack.count} ${pack.unit}`;
const words = { write } as never;
const row = (values: Partial<ListItemDTO>, pack_size: number | null = null, unit: 'g' | 'szt.' = 'g') =>
  ({ product: { unit, pack_size }, unit, amount: null, packs: null, pack_size: null, loose: {}, ...values }) as ListItemDTO;

it.each([
  ['two packs of an unknown size', row({ packs: 2 }), '2 op.'],
  ['one usual pack', row({ packs: 1 }, 500), '500 g'],
  ['the name alone, when its pack is known', row({}, 500), '500 g'],
  ['a pack only for this time', row({ packs: 2, pack_size: 250 }, 500), '2 × 250 g'],
  ['a pack of eggs', row({ packs: 1, unit: 'szt.' }, 10, 'szt.'), '10 szt.'],
  ['pieces', row({ amount: 6, unit: 'szt.' }, null, 'szt.'), '6 szt.'],
  ['weight', row({ amount: 1500 }), '1.5 kg'],
  ['a measure that cannot be weighed', row({ loose: { pęczek: 1 } }), '1 pęczek'],
  ['what the meals need, when nobody knows the pack', row({ needed_amount: 33.4 }), '34 g'],
  ['full packs of what the meals need, when the size is known only later', row({ needed_amount: 1200 }, 500), '3 × 500 g'],
  ['what the meals need, when only the server can count its packs', row({ needed_amount: 3, unit: 'szt.' }, 500), '3 szt.'],
  ['one that was chosen, though the meals need three', row({ amount: 1, needed_amount: 3, unit: 'szt.' }, null, 'szt.'), '1 szt.'],
  ['one pack that was chosen, though nobody knows its size', row({ packs: 1, needed_amount: 240 }), '1 op.'],
  ['three cloves of garlic from the meals', row({ needed_amount: 3, unit: 'szt.' }, null, 'szt.'), '3 szt.'],
  ['the name alone, which is one to take from the shelf', row({}), '1 op.'],
  ['a piece by name alone', row({ unit: 'szt.' }, null, 'szt.'), '1 szt.'],
  ['no half of an onion', row({ needed_amount: 0.5, unit: 'szt.' }, null, 'szt.'), '1 szt.'],
])('gives a row %s', (_, item, value) => {
  expect(rowQuantity(item, words).replaceAll('\u00a0', ' ')).toBe(value);
});

it('says after buying a part how much of it was bought', () => {
  const onions = { ...row({ amount: 2, needed_amount: 2, unit: 'szt.' }, null, 'szt.'), id: 'a', checked_at: null };
  const rows = checkRow([onions], { id: 'a', checked: true, at: '2026-12-23', bought: { amount: 1 }, rest_id: 'b' });
  expect(rows.map((one) => rowQuantity(one, words))).toEqual(['1 szt.', '1 szt.']);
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
