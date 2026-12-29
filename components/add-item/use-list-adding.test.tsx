/// <reference types="jest" />
import { onlineManager, QueryClientProvider } from '@tanstack/react-query';
import { useEffect } from 'react';
import { act, create, type ReactTestRenderer } from 'react-test-renderer';
import type { Adding } from '@/components/add-item/adding';
import { usualAmount } from '@/components/add-item/amounts';
import { keys } from '@/data/keys';
import { useList } from '@/data/list';
import type { ProductOption } from '@/data/products';
import { queryClient } from '@/query-client';
import { useListAdding } from './use-list-adding';

jest.mock('@/lib/api', () => {
  const api = { get: jest.fn(() => new Promise(() => {})), put: jest.fn(() => Promise.resolve(null)) };
  return { api, apiFor: () => api, request: api.get };
});

const butter: ProductOption = { id: 1, name: 'Masło', aisle: 'nabial-i-jajka', unit: 'g', pack_size: null };
const cream: ProductOption = { id: null, name: 'krem babci', aisle: 'inne', unit: 'szt.', pack_size: null };

let adding: Adding;
let rows: NonNullable<ReturnType<typeof useList>['data']>;
let app: ReactTestRenderer;
function Screen() {
  const current = useListAdding();
  const { data = [] } = useList();
  useEffect(() => {
    adding = current;
    rows = data;
  });
  return null;
}
const run = (task: () => unknown) =>
  act(async () => {
    task();
    // The queries tell about changes a moment later.
    await new Promise((done) => setTimeout(done));
  });
const put = (option: ProductOption, packs?: number) =>
  run(() => adding.put(option, { amountFor: (one) => (packs ? { count: packs, unit: 'op.' } : usualAmount(one)), isWritten: !!packs, isFrozen: false }, () => {}));
const onList = () => rows.map(({ product: { name }, packs, amount }) => [name, packs ?? amount]);
const open = (key: string) => run(() => app.update(<QueryClientProvider client={queryClient}><Screen key={key} /></QueryClientProvider>));

beforeEach(async () => {
  onlineManager.setOnline(false);
  queryClient.setQueryData(keys.list, []);
  act(() => { app = create(<QueryClientProvider client={queryClient}><Screen /></QueryClientProvider>); });
});
afterEach(() => {
  act(() => app.unmount());
  queryClient.clear();
});

it('changes the number of what was just added', async () => {
  await put(butter);
  expect(adding.added).toMatchObject([{ option: butter, wasThere: false }]);
  await put(butter, 2);
  expect(onList()).toEqual([['Masło', 2]]);
  await put(butter, 3);
  expect(onList()).toEqual([['Masło', 3]]);
});

it('never takes anything away when the name is written again', async () => {
  await put(butter);
  await put(butter);
  await put(cream);
  await put({ ...cream, name: 'Krem babci' });
  expect(onList()).toEqual([['Masło', null], ['krem babci', null]]);
});

it('takes back what was added, also after the number has changed', async () => {
  await put(butter);
  await put(butter, 2);
  await run(() => adding.takeBack(butter));
  expect(onList()).toEqual([]);
  expect(adding.added).toEqual([]);
  await put(butter);
  expect(onList()).toEqual([['Masło', null]]);
});

it('adds to what was on the List before and gives back the number from then', async () => {
  await put(butter, 4);
  await open('again');
  await put(butter, 1);
  expect(onList()).toEqual([['Masło', 5]]);
  await put(butter, 2);
  expect(onList()).toEqual([['Masło', 6]]);
  expect(adding.added).toMatchObject([{ wasThere: true, amount: { count: 2 } }]);
  await run(() => adding.takeBack(butter));
  expect(onList()).toEqual([['Masło', 4]]);
});

it('writes anew what was bought or removed in the meantime', async () => {
  await put(butter, 2);
  await run(() => queryClient.setQueryData(keys.list, rows.map((row) => ({ ...row, checked_at: '2026-12-04T10:00:00Z' }))));
  expect(adding.added).toEqual([]);
  await put(butter);
  expect(rows).toHaveLength(2);
});

it('adds a thing once also when the List could not be fetched', async () => {
  await run(() => queryClient.removeQueries({ queryKey: keys.list }));
  await open('again');
  await put(butter);
  await put(butter);
  await put(butter, 2);
  await run(() => queryClient.setQueryData(keys.list, []));
  expect(onList()).toEqual([['Masło', 2]]);
});
