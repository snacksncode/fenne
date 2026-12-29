/// <reference types="jest" />
import { toBuy } from './need';

it('buys whole packs for all that the recipe needs, or nothing', () => {
  const flour = { unit: 'g', pack_size: 500 } as const;
  expect(toBuy(flour, 600, 200)).toEqual({ count: 2, unit: 'op.', pack: { count: 500, unit: 'g' } });
  expect(toBuy(flour, 600, 600)).toBeUndefined();
  expect(toBuy(flour, 600, null)).toMatchObject({ count: 2 });
  expect(toBuy({ unit: 'szt.', pack_size: null }, 2 / 3, 0.667)).toBeUndefined();
  expect(toBuy({ unit: 'szt.', pack_size: 10 }, 12, 0)).toEqual({ count: 20, unit: 'szt.' });
  // As many as the shopping says, also when it is only half a gram more, but not because of a rounding.
  expect(toBuy({ unit: 'g', pack_size: 1000 }, 1000.5, 0)).toMatchObject({ count: 2 });
  expect(toBuy({ unit: 'g', pack_size: 1000 }, 1000.0000001, 0)).toMatchObject({ count: 1 });
  expect(toBuy({ unit: 'szt.', pack_size: null }, 1.5, 0)).toEqual({ count: 2, unit: 'szt.' });
});
