/// <reference types="jest" />
import { applyStockChange, applyStockUndo, type HomeItemDTO } from './home';

const product = { id: 1, name: 'Mąka', aisle: 'do-pieczenia', unit: 'g', remind: false, pack_size: 1000 } as const;
const item: HomeItemDTO = {
  product, fresh: 500, frozen: 0, needed: 200, loose: {}, free: 300,
  since: '2026-11-30', expires_on: '2026-12-14', last_bought_on: '2026-11-30', meals: [],
};
const action = { product_id: 1, request_id: 'a', at: '2026-12-04T12:00:00.000Z' };
const other = { ...item, product: { ...product, id: 2 } };

it('sets an amount in the unit of the product and starts its time again', () => {
  const [changed, untouched] = applyStockChange([item, other], { ...action, kind: 'set', amount: 1.5, unit: 'kg' });
  expect(changed).toEqual({ ...item, fresh: 1500, free: 1300, since: '2026-12-04', expires_on: '2026-12-18' });
  expect(untouched).toBe(other);
});

it('leaves an amount that only the server can convert unknown', () => {
  const [changed] = applyStockChange([item], { ...action, kind: 'set', amount: 2, unit: 'szt.' });
  expect(changed).toMatchObject({ fresh: null, free: null });
});

it('removes what is gone but keeps the frozen part', () => {
  const gone = { ...action, kind: 'set', amount: 0, unit: 'g' } as const;
  expect(applyStockChange([item, other], gone)).toEqual([other]);
  expect(applyStockChange([{ ...item, frozen: 300 }], gone)).toMatchObject([{ fresh: 0, frozen: 300, free: 100, expires_on: null }]);
});

it('confirms without changing the amount, also twice and with an earlier day', () => {
  const have = { ...action, kind: 'have', since: '2026-12-02' } as const;
  const once = applyStockChange([item], have);
  expect(once).toEqual([{ ...item, since: '2026-12-02', expires_on: '2026-12-16' }]);
  expect(applyStockChange(once, have)).toEqual(once);
});

it('confirms something recorded as gone as "some"', () => {
  expect(applyStockChange([{ ...item, fresh: 0, frozen: 300 }], { ...action, kind: 'have' })).toMatchObject([{ fresh: null, free: null }]);
});

it('shows something that was not at home, also twice', () => {
  const have = { ...action, product, kind: 'have' } as const;
  const once = applyStockChange([other], have);
  expect(once).toMatchObject([other, { product, fresh: null, free: null, since: '2026-12-04' }]);
  expect(applyStockChange(once, have)).toEqual(once);
  expect(applyStockChange([], { ...have, kind: 'set', amount: 0, unit: 'g' })).toEqual([]);
});

it('undoes a change of something that was and that was not at home', () => {
  const undo = { product_id: 1, request_id: 'a' };
  expect(applyStockUndo([other], { ...undo, previous: item })).toEqual([other, item]);
  expect(applyStockUndo([item, other], { ...undo, previous: null })).toEqual([other]);
});
