import { onlineManager, QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, create, type ReactTestRenderer } from 'react-test-renderer';
import { keys } from '@/data/keys';
import { api, request } from '@/lib/api';
import type { DraftIngredient } from '@/lib/recipe-draft';
import { IngredientSheet } from './ingredient-sheet';

const mockDismiss = jest.fn();
jest.mock('react-i18next', () => ({
  useTranslation: () => ({
    // "3 łyżka", and words of the interface as their keys.
    t: (key: string, { defaultValue }: { defaultValue?: string } = {}) => defaultValue ?? key,
    i18n: { language: 'pl' },
  }),
}));
jest.mock('@/lib/api', () => ({ api: { get: jest.fn() }, request: jest.fn() }));
jest.mock('@/lib/haptics', () => ({ haptics: { refuse: () => {} } }));
jest.mock('@/lib/sheet-context', () => ({ useSheets: () => ({ dismiss: mockDismiss }) }));
jest.mock('@/components/native/sheet', () => ({ Sheet: 'Sheet' }));
jest.mock('@/components/native/section', () => ({ Section: 'Section' }));
jest.mock('@/components/native/row', () => ({ Row: 'Row' }));
jest.mock('@/components/native/pills', () => ({ Pills: 'Pills' }));
jest.mock('@/components/native/amount-dial', () => ({ AmountDial: 'AmountDial' }));
jest.mock('@/components/native/text', () => ({ Text: 'Text' }));

const milk = { id: 1, name: 'Mleko', aisle: 'nabial-i-jajka', unit: 'ml', conversions: [], catalog_id: 'mleko' };
const catalog = {
  miary: [
    { id: 'łyżka', en: 'tablespoon' },
    { id: 'kubek', en: 'mug' },
  ],
  produkty: [
    {
      id: 'mleko',
      pl: 'Mleko',
      en: 'Milk',
      dzial: 'nabial-i-jajka',
      baza: 'ml',
      przeliczniki: [{ ile: 100, miara: 'g', na: 97, zrodlo: 'USDA' }],
    },
  ],
};
const ingredient: DraftIngredient = { product_id: 1, name: 'Mleko', label: null, quantity: 250, unit: 'ml' };
const RIGHT = ['ml', 'g', 'łyżka', 'łyżeczka', 'szklanka', 'garść', 'other_unit'];

let client: QueryClient;
let screen: ReactTestRenderer;
let answer: { products: () => void; catalog: () => void };
/** What the pills said in every render, to catch also what is there only for a moment. */
let seen: string[][];

const wait = () =>
  act(async () => {
    await jest.advanceTimersByTimeAsync(10);
  });
const find = (type: string) => screen.root.findByType(type as never).props;
const pills = (): string[] => find('Pills').pills.map(({ label }: { label: string }) => label);
const look = () => {
  if (seen.at(-1)?.join() !== pills().join()) seen.push(pills());
};
const open = (data: { ingredient: DraftIngredient; isNew?: boolean } = { ingredient }) => {
  act(() => {
    screen = create(
      <QueryClientProvider client={client}>
        <IngredientSheet sheetId="recipe-ingredient" data={data} />
      </QueryClientProvider>
    );
  });
  look();
};
const load = async (what: 'products' | 'catalog') => {
  answer[what]();
  await wait();
  look();
};

beforeEach(() => {
  jest.useFakeTimers();
  seen = [];
  answer = { products: () => {}, catalog: () => {} };
  jest.mocked(api.get).mockReturnValue(new Promise((done) => (answer.products = () => done([milk]))) as never);
  jest
    .mocked(request)
    .mockReturnValue(
      new Promise((done) => (answer.catalog = () => done({ data: catalog, status: 200, etag: null }))) as never
    );
  client = new QueryClient({ defaultOptions: { queries: { gcTime: Infinity, retry: false } } });
  mockDismiss.mockClear();
});
afterEach(() => {
  act(() => screen.unmount());
  client.clear();
  onlineManager.setOnline(true);
  jest.useRealTimers();
});

it('has the right units at once when the products and the catalogue are known', () => {
  client.setQueryData(keys.products, [milk]);
  client.setQueryData(keys.catalog, { ...catalog, etag: null });
  open();
  expect(seen).toEqual([RIGHT]);
});

it.each([
  ['products', 'catalog'],
  ['catalog', 'products'],
] as const)('shows only the unit of the ingredient until both are known (%s first)', async (first, second) => {
  open();
  await load(first);
  await load(second);
  expect(seen).toEqual([['ml'], RIGHT]);
});

it('waits also when the first fetch is started again', async () => {
  open();
  await act(async () => {
    await client.cancelQueries({ queryKey: keys.products });
  });
  look();
  await load('catalog');
  expect(seen).toEqual([['ml']]);
});

it('keeps the units it showed when the products change', async () => {
  client.setQueryData(keys.products, [milk]);
  client.setQueryData(keys.catalog, { ...catalog, etag: null });
  open();
  act(() => {
    client.setQueryData(keys.products, [{ ...milk, unit: 'g' }]);
  });
  await wait();
  look();
  expect(seen).toEqual([RIGHT]);
});

it('takes the unit of the product for an ingredient without one, and never a piece before', async () => {
  open({ ingredient: { ...ingredient, quantity: null, unit: null }, isNew: true });
  expect(seen).toEqual([[]]);
  expect(find('Sheet').save.isDisabled).toBe(true);
  await load('products');
  await load('catalog');
  expect(seen).toEqual([[], RIGHT]);
  act(() => find('AmountDial').onType(200));
  act(() => find('Sheet').save.onPress());
  expect(mockDismiss).toHaveBeenCalledWith('recipe-ingredient', expect.objectContaining({ quantity: 200, unit: 'ml' }));
});

it('offers the units from the kitchen without a connection', () => {
  onlineManager.setOnline(false);
  open();
  expect(pills()).toEqual(['ml', 'szt.', 'łyżka', 'łyżeczka', 'szklanka', 'garść', 'other_unit']);
});
