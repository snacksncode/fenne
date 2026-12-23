/// <reference types="jest" />
import { onlineManager, QueryClientProvider } from '@tanstack/react-query';
import i18next from 'i18next';
import type { ReactElement } from 'react';
import { initReactI18next } from 'react-i18next';
import { act, create, type ReactTestRenderer } from 'react-test-renderer';
import HistoryScreen from '@/app/(app)/product/[id]/history';
import ProductScreen from '@/app/(app)/product/[id]/index';
import MergeScreen from '@/app/(app)/product/[id]/merge';
import SettingsScreen from '@/app/(app)/product/[id]/settings';
import { PackSheet, ShelfSheet } from '@/components/products/field-sheets';
import { keys } from '@/data/keys';
import type { ProductDTO } from '@/data/products';
import pl from '@/i18n/pl';
import { api, request } from '@/lib/api';
import { ApiError } from '@/lib/errors';
import { queryClient } from '@/query-client';

const mockRouter = { push: jest.fn(), back: jest.fn(), dismiss: jest.fn(), replace: jest.fn() };
const mockPresent = jest.fn();
const mockShowMessage = jest.fn();
let mockIsFocused = true;

jest.mock('expo-router', () => ({
  useRouter: () => mockRouter,
  useNavigation: () => ({ isFocused: () => mockIsFocused }),
  useIsFocused: () => mockIsFocused,
  useLocalSearchParams: () => ({ id: '1' }),
}));
jest.mock('@/lib/api', () => {
  const api = { get: jest.fn(), post: jest.fn(), patch: jest.fn(), put: jest.fn(), delete: jest.fn() };
  return { api, apiFor: () => api, request: jest.fn(), getBaseUrl: () => '' };
});
jest.mock('@/lib/message', () => ({ showMessage: (message: object) => mockShowMessage(message), showError: jest.fn() }));
jest.mock('@/lib/sheet-context', () => ({
  useSheets: () => ({ present: mockPresent }),
  useSheetSession: () => ({ dismiss: jest.fn() }),
}));
jest.mock('@/hooks/use-styles', () => ({ createStyles: () => () => ({}), useColors: () => ({}) }));
jest.mock('@/hooks/use-large-text', () => ({ useLargeText: () => false }));
jest.mock('@/hooks/use-today', () => ({ useToday: () => '2026-12-04' }));
jest.mock('@/hooks/use-reconnect', () => ({ useReconnect: () => {} }));
jest.mock('@/components/home/stock', () => ({ Stock: 'Stock' }));
jest.mock('@/components/native/page', () => ({
  Page: ({ children }: { children: unknown }) => (typeof children === 'function' ? children({}) : children),
}));
jest.mock('@/components/native/search-page', () => ({ SearchPage: 'SearchPage' }));
jest.mock('@/components/native/section', () => ({
  Section: 'Section', SectionHeader: 'SectionHeader', INSET: 20, Placed: ({ children }: { children: unknown }) => children,
}));
jest.mock('@/components/native/row', () => ({ Row: 'Row' }));
jest.mock('@/components/native/switch-row', () => ({ SwitchRow: 'SwitchRow' }));
jest.mock('@/components/native/skeleton', () => ({ SkeletonRows: 'SkeletonRows' }));
jest.mock('@/components/native/states', () => ({ Empty: 'Empty', Pending: 'Pending' }));
jest.mock('@/components/native/aisle-tile', () => ({ AisleTile: 'AisleTile' }));
jest.mock('@/components/native/button', () => ({ Button: 'Button' }));
jest.mock('@/components/native/text', () => ({ Text: 'Text' }));
jest.mock('@/components/native/system-icon', () => ({ SystemIcon: 'SystemIcon' }));
jest.mock('@/components/native/sheet', () => ({ Sheet: 'Sheet' }));
jest.mock('@/components/native/field', () => ({ Field: 'Field' }));
jest.mock('@/components/native/chips', () => ({ Chips: 'Chips' }));
jest.mock('@/components/native/amount-dial', () => ({ AmountDial: 'AmountDial' }));

const flour: ProductDTO = {
  id: 1, name: 'Mąka', names: ['Mąka', 'Flour'], aisle: 'do-pieczenia', unit: 'g', pack_size: 1000, ask_pack: true,
  always_have: false, keep_days: null, shelf_days: null, remind: false, conversions: [], catalog_id: null, picks_count: 0,
  last_bought_at: null,
};
const butter: ProductDTO = { ...flour, id: 2, name: 'Masło', names: ['Masło'] };
const recipe = (id: number, name: string, productId: number) => ({
  id, name, ingredients: [{ id, label: null, quantity: 1, unit: 'g', product: { id: productId, name: '', aisle: '' } }],
});
const catalog = { wersja: 1, dzialy: [{ id: 'do-pieczenia', pl: 'Do pieczenia', en: 'Baking' }], miary: [], produkty: [] };
const notFound = new ApiError(404, { base: ['not_found'] });

/** What the server has. An error is thrown, and what is missing never comes. */
let server: Record<string, unknown>;
let app: ReactTestRenderer;

const settle = (ms = 1000) => act(async () => { await jest.advanceTimersByTimeAsync(ms); });
const open = async (screen: ReactElement) => {
  act(() => { app = create(<QueryClientProvider client={queryClient}>{screen}</QueryClientProvider>); });
  await settle();
};
const all = (type: string) => app.root.findAllByType(type as never).map(({ props }) => props);
const names = () => all('Row').map(({ name }) => name);
const row = (name: string) => all('Row').find((props) => props.name === name)!;
const failing = () => all('Pending').map(({ what }) => what);

beforeAll(async () => {
  // eslint-disable-next-line import/no-named-as-default-member
  await i18next.use(initReactI18next).init({ lng: 'pl', resources: { pl }, defaultNS: 'common', interpolation: { escapeValue: false } });
});
beforeEach(() => {
  jest.useFakeTimers({ now: new Date('2026-12-04T17:00:00.000Z') });
  jest.resetAllMocks();
  mockIsFocused = true;
  onlineManager.setOnline(true);
  queryClient.setDefaultOptions({ queries: { retry: false, gcTime: Infinity }, mutations: { networkMode: 'always', gcTime: Infinity } });
  server = { '/products': [flour, butter], '/home': [], '/recipes': [], '/family': null, '/meals': [], '/products/1/movements': [] };
  jest.mocked(api.get).mockImplementation((path) => {
    const answer = server[path.split('?')[0]!];
    if (answer === undefined) return new Promise(() => {});
    return answer instanceof Error ? Promise.reject(answer) : Promise.resolve(answer as never);
  });
  jest.mocked(request).mockResolvedValue({ status: 200, data: catalog, meta: null, etag: null } as never);
});
afterEach(() => {
  act(() => app.unmount());
  queryClient.clear();
  jest.useRealTimers();
});

describe('the card', () => {
  it('shows every recipe with the product, not only the planned ones', async () => {
    server['/recipes'] = [recipe(1, 'Naleśniki', 1), recipe(2, 'Placki', 1), recipe(3, 'Tosty', 2)];
    server['/meals'] = [{ id: 9, name: 'Naleśniki', date: '2026-12-05', category: 'dinner', recipe_id: 1 }];
    await open(<ProductScreen />);
    expect(names()).toEqual(['Naleśniki', 'Ustawienia', 'Historia', 'Naleśniki', 'Placki']);

    act(() => row('Placki').onPress());
    expect(mockRouter.push).toHaveBeenCalledWith({ pathname: '/recipe/[id]', params: { id: 2 } });
  });

  it('keeps the rest when one part could not be loaded', async () => {
    server['/home'] = new Error('No connection');
    await open(<ProductScreen />);
    expect(failing()).toEqual(['Nie udało się sprawdzić, ile tego macie.']);
    expect(names()).toEqual(['Ustawienia', 'Historia']);
  });

  it('does not say that a product is gone before the products are here', async () => {
    delete server['/products'];
    await open(<ProductScreen />);
    expect(all('Empty')).toEqual([]);
    expect(failing()).toEqual(['Nie udało się wczytać produktu.']);
  });
});

describe('a product that is gone', () => {
  beforeEach(() => { server['/products'] = [butter]; });

  it('leads to the one it was merged into and does not offer to bring it back', async () => {
    server['/products/1'] = butter;
    await open(<SettingsScreen />);
    const [{ text, action }] = all('Empty');
    expect([text, action.label]).toEqual(['Połączone z: Masło', 'Pokaż produkt']);

    act(() => action.onPress());
    expect(mockRouter.dismiss).toHaveBeenCalledWith(1);
    expect(mockRouter.replace).toHaveBeenCalledWith({ pathname: '/product/[id]', params: { id: 2 } });
  });

  it('can come back after it was deleted', async () => {
    server['/products/1'] = notFound;
    await open(<ProductScreen />);
    const [{ text, action }] = all('Empty');
    expect([text, action.label]).toEqual(['Tego produktu już nie ma.', 'Przywróć produkt']);

    jest.mocked(api.post).mockResolvedValue(flour);
    await act(async () => action.onPress());
    expect(api.post).toHaveBeenCalledWith('/products/1/restore');
  });

  it('offers nothing before it knows which of them it is', async () => {
    server['/products/1'] = new Error('No connection');
    await open(<ProductScreen />);
    expect(all('Empty')).toEqual([]);
    expect(failing()).toEqual(['Nie udało się wczytać produktu.']);
  });
});

describe('settings', () => {
  it('changes the unit at once, and the size of the pack goes away with it', async () => {
    let answer!: (product: ProductDTO) => void;
    jest.mocked(api.patch).mockReturnValue(new Promise((done) => { answer = done as never; }));
    mockPresent.mockResolvedValue('szt.');
    await open(<SettingsScreen />);
    expect([row('Jednostka').value, row('Jedno opakowanie').value]).toEqual(['g', '1\u00a0kg']);

    await act(async () => row('Jednostka').onPress());
    await settle(0);
    expect(api.patch).toHaveBeenCalledWith('/products/1', { unit: 'szt.', pack_size: null });
    expect([row('Jednostka').value, row('Jedno opakowanie').value]).toEqual(['sztuki', undefined]);

    server['/products'] = [{ ...flour, unit: 'szt.', pack_size: null }, butter];
    await act(async () => answer(flour));
    await settle();
    expect(row('Jednostka').value).toBe('sztuki');
  });

  it('gives back what was there and says what was not saved', async () => {
    jest.mocked(api.patch).mockRejectedValue(new ApiError(500, {}));
    mockPresent.mockResolvedValue('ml');
    await open(<SettingsScreen />);
    await act(async () => row('Jednostka').onPress());
    await settle();
    expect(row('Jednostka').value).toBe('g');
    expect(mockShowMessage.mock.calls[0][0].text).toMatch(/^Nie zapisano zmiany „Jednostka”\. /);
  });

  it('shows two quick changes together', async () => {
    jest.mocked(api.patch).mockReturnValue(new Promise(() => {}));
    await open(<SettingsScreen />);
    const isOn = (name: string) => all('SwitchRow').find((props) => props.name === name)!;
    await act(async () => isOn('Przypomnij przy zakupach').onChange(true));
    await act(async () => isOn('Zawsze jest w domu').onChange(true));
    await settle(0);
    expect([isOn('Przypomnij przy zakupach').value, isOn('Zawsze jest w domu').value]).toEqual([true, true]);
  });

  it('stays as it was until the deleted product is left', async () => {
    jest.mocked(api.delete).mockImplementation(async () => { server['/products'] = [butter]; return null as never; });
    await open(<><ProductScreen /><SettingsScreen /></>);
    // What is at home is still being read again.
    delete server['/home'];
    await act(async () => row('Usuń produkt').onPress());
    await settle();
    expect(queryClient.getQueryData(keys.products)).toEqual([butter]);
    expect(all('Empty')).toEqual([]);
    expect(row('Usuń produkt')).toBeDefined();
  });
});

describe('sheets', () => {
  const data = { product: flour };
  const unitFor = (value: number | null) => {
    act(() => all('AmountDial')[0].onType(value));
    return all('AmountDial')[0].unit;
  };

  it('says the days in the right form', async () => {
    await open(<ShelfSheet sheetId="product-shelf" data={data} />);
    expect([null, 1, 2, 5, 22, 1.5, NaN].map(unitFor)).toEqual(['dni', 'dzień', 'dni', 'dni', 'dni', 'dnia', 'dni']);
  });

  it('says the pieces in the right form', async () => {
    await open(<PackSheet sheetId="product-pack" data={{ product: { ...flour, unit: 'szt.' } }} />);
    expect([null, 1, 2, 5, 1.5, NaN].map(unitFor)).toEqual(['sztuk', 'sztuka', 'sztuki', 'sztuk', 'sztuki', 'sztuk']);
  });

  it('saves once when the check is touched twice', async () => {
    jest.mocked(api.patch).mockReturnValue(new Promise(() => {}));
    await open(<ShelfSheet sheetId="product-shelf" data={data} />);
    unitFor(5);
    const { save } = all('Sheet')[0];
    await act(async () => { save.onPress(); save.onPress(); });
    expect(api.patch).toHaveBeenCalledTimes(1);
  });
});

describe('history', () => {
  const movement = {
    id: 5, request_id: null, kind: 'purchase', amount: 500, unit: 'g', occurred_at: '2026-12-04T10:00:00.000Z', since: null,
    by_hand: false, frozen: false, undone: false, label: null, user: null, meal: null,
  };

  it('knows nothing yet, nothing at all and a failure apart', async () => {
    delete server['/products/1/movements'];
    await open(<HistoryScreen />);
    expect([failing(), all('Empty')]).toEqual([['Nie udało się wczytać historii.'], []]);
    act(() => app.unmount());
    queryClient.clear();

    server['/products/1/movements'] = [];
    await open(<HistoryScreen />);
    expect([failing(), all('Empty')[0].text]).toEqual([[], 'Nie ma jeszcze żadnych zmian.']);
  });

  it('hides an undone entry at once and shows it again when that fails', async () => {
    server['/products/1/movements'] = [movement];
    let refuse!: (error: Error) => void;
    jest.mocked(api.put).mockReturnValue(new Promise((_, fail) => { refuse = fail; }));
    await open(<HistoryScreen />);
    act(() => row('Zakup').actions[0].onPress());
    expect(row('Zakup')).toBeUndefined();

    await act(async () => refuse(new ApiError(500, {})));
    expect(row('Zakup')).toBeDefined();
    expect(mockShowMessage.mock.calls[0][0].text).toMatch(/^Nie cofnięto zmiany\. /);
  });
});

describe('merging', () => {
  const search = (query: string) => act(async () => all('SearchPage')[0].onQueryChange(query));

  it('says what was not found and clears it', async () => {
    await open(<MergeScreen />);
    await search('Trufle');
    expect(names()).toEqual(['Nie ma „Trufle”.']);
    act(() => row('Nie ma „Trufle”.').onPress());
    expect(all('SearchPage')[0].query).toBe('');
  });

  it('does not say that there is no such product before the products are here', async () => {
    delete server['/products'];
    await open(<MergeScreen />);
    await search('Masło');
    expect([names(), failing()]).toEqual([[], ['Nie udało się wczytać produktów.']]);
  });

  it('merges once, also after a second touch, and leaves an earlier closed screen alone', async () => {
    let answer!: (product: ProductDTO) => void;
    jest.mocked(api.post).mockReturnValue(new Promise((done) => { answer = done as never; }));
    await open(<MergeScreen />);
    await search('Masło');
    const { onPress } = row('Masło');
    await act(async () => { onPress(); onPress(); });
    expect(api.post).toHaveBeenCalledTimes(1);

    mockIsFocused = false;
    await act(async () => answer(flour));
    await settle();
    expect(mockRouter.back).not.toHaveBeenCalled();
    expect(mockShowMessage.mock.calls[0][0].text).toBe('Połączone z: Masło');
  });
});
