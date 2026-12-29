import { onlineManager, QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useState } from 'react';
import { act, create, type ReactTestRenderer } from 'react-test-renderer';
import { keys } from '@/data/keys';
import { api, request } from '@/lib/api';
import type { DraftIngredient } from '@/lib/recipe-draft';
import { IngredientSheet } from './ingredient-sheet';

jest.mock('react-i18next', () => ({
  useTranslation: () => ({
    // "3 łyżka", and words of the interface as their keys.
    t: (key: string, { defaultValue }: { defaultValue?: string } = {}) => defaultValue ?? key,
    i18n: { language: 'pl' },
  }),
}));
jest.mock('@/lib/api', () => ({ api: { get: jest.fn() }, request: jest.fn() }));
jest.mock('@/hooks/use-styles', () => ({ useColors: () => ({}) }));
jest.mock('@/components/ui/aisle-icon', () => ({ AisleIcon: 'AisleIcon' }));
jest.mock('@/components/ui/bars', () => ({ CloseButton: 'CloseButton', TopButton: 'TopButton' }));
jest.mock('@/components/ui/options', () => ({ OptionRows: 'OptionRows' }));
jest.mock('@/components/ui/rows', () => ({ Chips: 'Chips' }));
jest.mock('@/components/products/amount-stepper', () => ({ AmountStepper: 'AmountStepper' }));
jest.mock('@/components/native/text', () => ({ Text: 'Text', MOST: {} }));

const milk = { id: 1, name: 'Mleko', names: ['Mleko'], picks_count: 0, aisle: 'nabial-i-jajka', unit: 'ml', conversions: [], catalog_id: 'mleko' };
const catalog = {
  miary: [
    { id: 'łyżka', en: 'tablespoon', ml: 15 },
    { id: 'kubek', en: 'mug' },
  ],
  produkty: [
    {
      id: 'mleko',
      pl: 'Mleko',
      en: 'Milk',
      dzial: 'nabial-i-jajka',
      baza: 'ml',
      synonimy_pl: [],
      synonimy_en: [],
      przeliczniki: [{ ile: 100, miara: 'g', na: 97, zrodlo: 'USDA' }],
    },
  ],
};
const ingredient: DraftIngredient = { product_id: 1, name: 'Mleko', label: null, quantity: 250, unit: 'ml' };
const RIGHT = ['ml', 'g', 'łyżka', 'łyżeczka', 'szklanka', 'garść', 'other_unit'];

let client: QueryClient;
let screen: ReactTestRenderer;
let answer: { products: () => void; catalog: () => void };
/** What the sheet has made of the ingredient. */
let now: DraftIngredient;
/** What the chips said in every render, to catch also what is there only for a moment. */
let seen: string[][];

const wait = () =>
  act(async () => {
    await jest.advanceTimersByTimeAsync(10);
  });
const find = (type: string) => screen.root.findByType(type as never).props;
const units = (): string[] => find('Chips').options.map(find('Chips').nameOf);
const chosen = () => find('Chips').chosen;
const choose = (unit: string) => act(() => find('Chips').onChoose(unit));
const rename = (name: string) => act(() => screen.root.findAll(({ props }) => props.accessibilityLabel === 'ingredient_name')[0]!.props.onChangeText(name));
const look = () => {
  if (seen.at(-1)?.join() !== units().join()) seen.push(units());
};
function Sheet({ first }: { first: DraftIngredient }) {
  const [shown, setShown] = useState(first);
  const change = (next: DraftIngredient) => {
    now = next;
    setShown(next);
  };
  return <IngredientSheet ingredient={shown} onChange={change} onRemove={() => {}} onClose={() => {}} />;
}
const open = (first = ingredient) => {
  act(() => {
    screen = create(
      <QueryClientProvider client={client}>
        <Sheet first={first} />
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

const known = () => {
  client.setQueryData(keys.products, [milk]);
  client.setQueryData(keys.catalog, { ...catalog, etag: null });
};

it('keeps the amount in another unit when it can be counted', () => {
  known();
  open();
  choose('łyżka');
  expect(now).toMatchObject({ quantity: 16.67, unit: 'łyżka' });
  choose('garść');
  expect(now).toMatchObject({ quantity: 1, unit: 'garść' });
  // Back to what was there.
  choose('ml');
  expect(now).toMatchObject({ quantity: 250, unit: 'ml' });
});

it('has no number for an ingredient "do smaku" or without an amount', () => {
  known();
  open({ ...ingredient, quantity: null, unit: null });
  expect(screen.root.findAllByType('AmountStepper' as never)).toHaveLength(0);
  expect(chosen()).toBeUndefined();
  choose('ml');
  expect(now).toMatchObject({ quantity: 100, unit: 'ml' });
  choose('other');
  choose('do smaku');
  expect(now).toMatchObject({ quantity: null, unit: 'do smaku' });
  expect(screen.root.findAllByType('AmountStepper' as never)).toHaveLength(0);
});

it('changes the name without the amount that was changed before', () => {
  known();
  open();
  act(() => find('AmountStepper').onChange({ count: 300, unit: 'ml' }));
  rename('Mleko bez laktozy');
  expect(now).toMatchObject({ product_id: 1, label: 'Mleko bez laktozy', quantity: 300 });
  rename('');
  expect(now).toMatchObject({ product_id: 1, label: null, quantity: 300 });
});

it('offers the units from the kitchen without a connection', () => {
  onlineManager.setOnline(false);
  open();
  expect(units()).toEqual(['ml', 'szt.', 'łyżka', 'łyżeczka', 'szklanka', 'garść', 'other_unit']);
});
