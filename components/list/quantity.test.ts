/// <reference types="jest" />
import type { ListItemDTO } from '@/data/list';
import { fullQuantityText, quantityText, rowQuantity } from './quantity';

const format = (quantity: number | null, unit: string | null) => `${quantity} ${unit}`;
const row = (values: Partial<ListItemDTO>, pack_size: number | null = null, unit: 'g' | 'szt.' = 'g') =>
  ({ product: { unit, pack_size }, unit, amount: null, packs: null, pack_size: null, loose: {}, ...values }) as ListItemDTO;

const cases: [string, ListItemDTO, string, string][] = [
  ['one thing without a known pack', row({}), '', '1 szt.'],
  ['two of them', row({ packs: 2 }), '× 2', '2 szt.'],
  ['one usual pack', row({ packs: 1 }, 500), '500 g', '500 g'],
  ['a pack only for this time', row({ packs: 2, pack_size: 250 }, 500), '2 × 250 g', '2 × 250 g'],
  ['a pack of eggs', row({ packs: 1 }, 10, 'szt.'), '× 10', '10 szt.'],
  ['pieces', row({ amount: 6, unit: 'szt.' }, null, 'szt.'), '× 6', '6 szt.'],
  ['weight', row({ amount: 300 }), '300 g', '300 g'],
  ['a measure that cannot be weighed', row({ loose: { pęczek: 1 } }), '1 pęczek', '1 szt.'],
];

it.each(cases)('%s', (_, item, short, full) => {
  expect(quantityText(item, format as never).replaceAll(' ', ' ')).toBe(short);
  expect(fullQuantityText(item, format as never).replaceAll(' ', ' ')).toBe(full);
});

it.each([
  ['nothing for a single thing', row({}), ''],
  ['two of them', row({ packs: 2 }), '2 szt.'],
  ['what the meals need, when nobody knows the pack', row({ needed_amount: 33.4 }), 'ok. 34 g'],
  ['no half of an onion', row({ needed_amount: 0.5, unit: 'szt.' }, null, 'szt.'), ''],
])('gives a row %s', (_, item, value) => {
  const estimate = (amount: number, { unit }: { unit: string }) => `ok. ${amount} ${unit}`;
  expect(rowQuantity(item, { format, estimate } as never, 'szt.').replaceAll('\u00a0', ' ')).toBe(value);
});
