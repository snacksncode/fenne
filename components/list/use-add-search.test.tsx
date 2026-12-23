/// <reference types="jest" />
import { onlineManager, QueryClientProvider } from '@tanstack/react-query';
import { useEffect, type ReactElement } from 'react';
import { act, create, type ReactTestRenderer } from 'react-test-renderer';
import { keys } from '@/data/keys';
import { useList } from '@/data/list';
import type { ProductOption } from '@/data/products';
import { queryClient } from '@/query-client';
import { useAddSearch } from './use-add-search';

jest.mock('@/lib/api', () => {
  const api = { get: jest.fn(() => new Promise(() => {})), put: jest.fn(() => Promise.resolve(null)) };
  return { api, apiFor: () => api, request: api.get };
});
jest.mock('@/components/products/found-products', () => ({ FoundProducts: () => null }));
jest.mock('react-i18next', () => ({
  ...jest.requireActual('react-i18next'),
  useTranslation: () => ({ t: (key: string) => key, i18n: { language: 'pl' } }),
}));

const product = (id: number, name: string, unit: string) => ({
  id, name, names: [name], aisle: 'nabial-i-jajka', unit, pack_size: null, catalog_id: null, picks_count: 0, last_bought_at: null,
});

let search: ReturnType<typeof useAddSearch>;
let rows: NonNullable<ReturnType<typeof useList>['data']>;
let app: ReactTestRenderer;
function Screen() {
  const current = useAddSearch();
  const { data = [] } = useList();
  useEffect(() => {
    search = current;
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
const enter = async (text: string) => {
  await run(() => search.onChange(text));
  await run(() => search.onSubmit!(text));
};
const touch = (pickOption: (props: { added: { option: ProductOption }[]; typed: ProductOption | null }) => ProductOption) =>
  run(() => {
    const { props } = search.results as ReactElement<{ added: { option: ProductOption }[]; typed: ProductOption | null; onPick: (option: ProductOption) => void }>;
    props.onPick(pickOption(props));
  });
const onList = () => rows.map(({ product: { name }, packs, amount }) => [name, packs ?? amount]);

beforeEach(async () => {
  onlineManager.setOnline(false);
  queryClient.setQueryData(keys.list, []);
  queryClient.setQueryData(keys.products, [product(1, 'Masło', 'g'), product(2, 'Jajka', 'szt.')]);
  act(() => { app = create(<QueryClientProvider client={queryClient}><Screen /></QueryClientProvider>); });
  await run(() => search.onOpenChange!(true));
});
afterEach(() => {
  act(() => app.unmount());
  queryClient.clear();
});

it('changes the number when the same thing is written again with one', async () => {
  await enter('masło');
  await enter('masło 2');
  expect(onList()).toEqual([['Masło', 2]]);
  await enter('masło 3');
  expect(onList()).toEqual([['Masło', 3]]);
});

it('never takes anything away with the key of the keyboard', async () => {
  await enter('masło');
  await enter('masło');
  expect(onList()).toEqual([['Masło', null]]);
  expect(search.query).toBe('');
  await enter('krem babci');
  await enter('Krem babci');
  expect(onList()).toEqual([['krem babci', null], ['Masło', null]]);
  await run(() => search.onChange('krem babci'));
  await touch(({ typed }) => typed!);
  expect(rows).toHaveLength(2);
});

it('takes back what was added with a second touch, also after the number has changed', async () => {
  await enter('masło');
  await enter('masło 2');
  await touch(({ added }) => added[0].option);
  expect(onList()).toEqual([]);
  await enter('masło');
  expect(onList()).toEqual([['Masło', null]]);
});

it('gives back the number from before', async () => {
  await enter('masło 4');
  await run(() => search.onOpenChange!(true));
  await enter('masło');
  await enter('masło 2');
  expect(onList()).toEqual([['Masło', 2]]);
  await touch(({ added }) => added[0].option);
  expect(onList()).toEqual([['Masło', 4]]);
});

it('knows a thing in another form', async () => {
  await enter('jajek');
  expect(onList()).toEqual([['Jajka', null]]);
});

it('adds a thing once also when the List could not be fetched', async () => {
  await run(() => queryClient.removeQueries({ queryKey: keys.list }));
  await run(() => app.update(<QueryClientProvider client={queryClient}><Screen key="again" /></QueryClientProvider>));
  await enter('masło');
  await enter('masło');
  await enter('masło 2');
  await run(() => queryClient.setQueryData(keys.list, []));
  expect(onList()).toEqual([['Masło', 2]]);
});
