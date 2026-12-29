/// <reference types="jest" />
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { createElement } from 'react';
import { act, create } from 'react-test-renderer';
import { applyStockChange, type HomeItemDTO, useHome, useShownHome } from './home';
import { keys } from './keys';

const product = { id: 1, name: 'Mąka', aisle: 'do-pieczenia', unit: 'g', remind: false, shows_at_home: true, pack_size: 1000 } as const;
const item: HomeItemDTO = {
  product, fresh: 500, frozen: 0,
  since: '2026-11-30', expires_on: '2026-12-14', last_bought_on: '2026-11-30', meals: [],
};
const action = { product_id: 1, request_id: 'a', at: '2026-12-04T12:00:00.000Z' };
const other = { ...item, product: { ...product, id: 2 } };

it('sets an amount in the unit of the product and starts its time again', () => {
  const [changed, untouched] = applyStockChange([item, other], { ...action, kind: 'set', amount: 1.5, unit: 'kg' });
  expect(changed).toEqual({ ...item, fresh: 1500, since: '2026-12-04', expires_on: '2026-12-18' });
  expect(untouched).toBe(other);
});

it('leaves an amount that only the server can convert unknown', () => {
  const [changed] = applyStockChange([item], { ...action, kind: 'set', amount: 2, unit: 'szt.' });
  expect(changed).toMatchObject({ fresh: null });
});

it('removes what is gone but keeps the frozen part', () => {
  const gone = { ...action, kind: 'set', amount: 0, unit: 'g' } as const;
  expect(applyStockChange([item, other], gone)).toEqual([other]);
  expect(applyStockChange([{ ...item, frozen: 300 }], gone)).toMatchObject([{ fresh: 0, frozen: 300, expires_on: null }]);
});

it('confirms without changing the amount, also twice and with an earlier day', () => {
  const have = { ...action, kind: 'have', since: '2026-12-02' } as const;
  const once = applyStockChange([item], have);
  expect(once).toEqual([{ ...item, since: '2026-12-02', expires_on: '2026-12-16' }]);
  expect(applyStockChange(once, have)).toEqual(once);
});

it('confirms something recorded as gone as "some"', () => {
  const have = { ...action, kind: 'have' } as const;
  expect(applyStockChange([{ ...item, fresh: 0 }], have)).toMatchObject([{ fresh: null, frozen: 0 }]);
  // What is in the freezer is there, so nothing else has to be.
  expect(applyStockChange([{ ...item, fresh: 0, frozen: 300 }], have)).toMatchObject([{ fresh: 0, frozen: 300 }]);
});

it('moves into the freezer and out of it once, also when the data already has it', () => {
  const freeze = { ...action, kind: 'move', frozen: true, amount: 200, unit: 'g', left: { fresh: 300, frozen: 200 } } as const;
  const once = applyStockChange([item], freeze);
  expect(once).toEqual([{ ...item, fresh: 300, frozen: 200 }]);
  expect(applyStockChange(once, freeze)).toEqual(once);
  // Taken out, its time starts again.
  const thaw = { ...action, kind: 'move', frozen: false, left: { fresh: 500, frozen: 0 } } as const;
  expect(applyStockChange(once, thaw)).toEqual([{ ...item, since: '2026-12-04', expires_on: '2026-12-18' }]);
});

it('shows something that was not at home, also twice', () => {
  const have = { ...action, product, kind: 'have' } as const;
  const once = applyStockChange([other], have);
  expect(once).toMatchObject([other, { product, fresh: null, since: '2026-12-04' }]);
  expect(applyStockChange(once, have)).toEqual(once);
  expect(applyStockChange([], { ...have, kind: 'set', amount: 0, unit: 'g' })).toEqual([]);
});

it('shows food at home and still knows the rest', () => {
  const client = new QueryClient();
  const paper = { ...other, product: { ...other.product, shows_at_home: false } };
  client.setQueryData(keys.home, [item, paper]);
  const seen: unknown[] = [];
  const Probe = () => {
    seen.push(useShownHome().data, useHome().data);
    return null;
  };
  act(() => {
    create(createElement(QueryClientProvider, { client }, createElement(Probe)));
  });
  expect(seen.slice(-2)).toEqual([[item], [item, paper]]);
  client.clear();
});
