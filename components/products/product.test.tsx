/// <reference types="jest" />
import { onlineManager, QueryClientProvider } from '@tanstack/react-query';
import i18next from 'i18next';
import type { ReactElement } from 'react';
import { initReactI18next } from 'react-i18next';
import { Keyboard } from 'react-native';
import { act, create, type ReactTestRenderer } from 'react-test-renderer';
import HomeScreen from '@/app/(app)/(tabs)/pantry/index';
import HistoryScreen from '@/app/(app)/product/[id]/history';
import MergeScreen from '@/app/(app)/product/[id]/merge';
import SettingsScreen from '@/app/(app)/product/[id]/settings';
import { ProductCard } from '@/components/products/product-card';
import { keys } from '@/data/keys';
import type { ProductDTO } from '@/data/products';
import pl from '@/i18n/pl';
import { api, request } from '@/lib/api';
import { closeChanges, openChanges } from '@/lib/changes';
import { ApiError } from '@/lib/errors';
import { closeProduct, type OpenedProduct, openProduct } from '@/lib/opened-product';
import { queryClient } from '@/query-client';

const mockRouter = { push: jest.fn(), back: jest.fn(), replace: jest.fn() };
const mockShowMessage = jest.fn();
let mockIsFocused = true;
let mockScreens: object;
const mockMoved = new Set<() => void>();

jest.mock('expo-router', () => ({
  // Made anew, because the module is asked for it before the constant above is there.
  router: {
    push: (to: string) => mockRouter.push(to), back: () => mockRouter.back(),
    replace: (to: string) => mockRouter.replace(to),
  },
  useRouter: () => mockRouter,
  useNavigation: () => ({ isFocused: () => mockIsFocused, addListener: () => () => {} }),
  useIsFocused: () => mockIsFocused,
  useLocalSearchParams: () => ({ id: '1' }),
  useRootNavigationState: () =>
    jest.requireActual('react').useSyncExternalStore((onMove: () => void) => (mockMoved.add(onMove), () => mockMoved.delete(onMove)), () => mockScreens),
}));
jest.mock('@/lib/api', () => {
  const api = { get: jest.fn(), post: jest.fn(), patch: jest.fn(), put: jest.fn(), delete: jest.fn() };
  return { api, apiFor: () => api, request: jest.fn(), getBaseUrl: () => '' };
});
jest.mock('@/lib/message', () => ({
  showMessage: (message: object) => mockShowMessage(message),
  showError: (error: Error, t: never, { what }: { what?: string } = {}) =>
    mockShowMessage({ text: [what, jest.requireActual('@/i18n/error-messages').errorMessage(error, t)].filter(Boolean).join(' ') }),
}));
jest.mock('@/lib/haptics', () => ({ haptics: { select: () => {}, check: () => {}, refuse: () => {}, done: () => {}, tap: () => {} } }));
jest.mock('@/hooks/use-styles', () => {
  const colors = () => new Proxy({}, { get: () => ({}) });
  return { createStyles: () => () => ({}), useColors: () => ({}), useCard: () => ({}), useAisleColors: () => ({}), useAislePalettes: colors, useMealColors: colors };
});
jest.mock('@/components/ui/swipe', () => ({ Swipe: 'Swipe', swipeActionsOf: () => ({}), closeSwiped: () => {} }));
jest.mock('@/components/ui/line-row', () => ({ LineRow: 'LineRow' }));
jest.mock('@/hooks/use-large-text', () => ({ useLargeText: () => false }));
jest.mock('@/hooks/use-today', () => ({ useToday: () => '2026-12-04' }));
jest.mock('@/hooks/use-reconnect', () => ({ useReconnect: () => {} }));

jest.mock('react-native-safe-area-context', () => ({ useSafeAreaInsets: () => ({ top: 0, bottom: 0 }) }));
const mockTogether = (...parts: unknown[]) => jest.requireActual('react').createElement('View', null, ...parts);
jest.mock('@/components/ui/page', () => ({ Page: ({ children, floating }: { children: unknown; floating: unknown }) => mockTogether(mockTogether(children), floating) }));
jest.mock('@/components/ui/sheet', () => ({
  BottomSheet: ({ isOpen, header, children }: { isOpen: boolean; header: unknown; children: unknown }) => (isOpen ? mockTogether(mockTogether(header), mockTogether(children)) : null),
}));
jest.mock('@/components/ui/rows', () => ({ RowIcon: 'RowIcon', Chips: 'Chips', Card: 'View' }));
jest.mock('@/components/ui/switch', () => ({ Switch: 'Switch' }));
jest.mock('@/components/ui/bars', () => ({
  Dock: 'View', DockButton: 'DockButton', GlassField: 'GlassField', CloseButton: 'CloseButton', TopButton: 'TopButton', useTabsBottom: () => 0,
}));
jest.mock('@/components/ui/options', () => ({ OptionRows: 'OptionRows', tallOf: () => 0, BigButton: 'BigButton' }));
jest.mock('@/components/ui/empty', () => ({ Empty: 'Empty' }));
jest.mock('@/components/products/amount-stepper', () => ({ AmountStepper: 'AmountStepper' }));
jest.mock('@/components/ui/aisle-icon', () => ({ AisleIcon: 'AisleIcon' }));
jest.mock('@/components/ui/pill', () => ({ Pill: 'Pill' }));
jest.mock('@/components/native/states', () => ({ Pending: 'Pending' }));
jest.mock('@/components/native/text', () => ({ Text: 'Text' }));
jest.mock('@/components/native/touch', () => ({ Touch: 'Touch' }));
jest.mock('@/components/native/error-line', () => ({ ErrorLine: 'ErrorLine' }));

const flour: ProductDTO = {
  id: 1, name: 'Mąka', names: ['Mąka', 'Flour'], aisle: 'do-pieczenia', unit: 'g', pack_size: 1000, ask_pack: true,
  always_have: false, shows_at_home: true, keep_days: null, shelf_days: null, remind: false, conversions: [], catalog_id: null, picks_count: 0,
  last_bought_at: null,
};
const butter: ProductDTO = { ...flour, id: 2, name: 'Masło', names: ['Masło'] };
const recipe = (id: number, name: string, productId: number) => ({
  id, name, meal_types: ['lunch'], ingredients: [{ id, label: null, quantity: 1, unit: 'g', product: { id: productId, name: '', aisle: '' } }],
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
const all = (type: string) => app.root.findAll((node) => (node.type as unknown) === type).map(({ props }) => props);
/** A row by the beginning of its label, and the amount at its end. */
const row = (name: string) => all('LineRow').find(({ label }) => label === name || label.startsWith(`${name}, `))!;
const valueOf = (name: string) => row(name).label.slice(name.length + 2);
const failing = () => all('Pending').map(({ what }) => what);
const options = () => all('OptionRows').flatMap((props) => props.options);
const option = (name: string) => options().find((one) => one.name === name);
const labelled = (label: string) => app.root.findAll(({ props }) => props.accessibilityLabel === label && !!props.onPress)[0]?.props;
const words = () => app.root.findAllByType('Text' as never).map(({ children }) => children.filter((child) => typeof child === 'string').join(''));

beforeAll(async () => {
  // eslint-disable-next-line import/no-named-as-default-member
  await i18next.use(initReactI18next).init({ lng: 'pl', resources: { pl }, defaultNS: 'common', interpolation: { escapeValue: false } });
});
beforeEach(() => {
  jest.useFakeTimers({ now: new Date('2026-12-04T17:00:00.000Z') });
  jest.resetAllMocks();
  mockIsFocused = true;
  mockScreens = tabs;
  onlineManager.setOnline(true);
  queryClient.setDefaultOptions({ queries: { retry: false, gcTime: Infinity }, mutations: { networkMode: 'always', gcTime: Infinity } });
  server = { '/products': [flour, butter], '/home': [], '/recipes': [], '/family': null, '/meals': [], '/list_items': [], '/products/1/movements': [] };
  jest.mocked(api.get).mockImplementation((path) => {
    const answer = server[path.split('?')[0]!];
    if (answer === undefined) return new Promise(() => {});
    return answer instanceof Error ? Promise.reject(answer) : Promise.resolve(answer as never);
  });
  jest.mocked(request).mockResolvedValue({ status: 200, data: catalog, meta: null, etag: null } as never);
  void openChanges(queryClient, '1-1');
});
afterEach(() => {
  act(() => {
    app.unmount();
    closeProduct();
  });
  closeChanges();
  queryClient.clear();
  jest.useRealTimers();
});

const tabs = { type: 'stack', index: 0, routes: [{ key: 'tabs' }] };
const settingsAbove = { type: 'stack', index: 1, routes: [{ key: 'tabs' }, { key: 'settings' }] };
const goTo = (screens: object) => act(() => {
  mockScreens = screens;
  mockMoved.forEach((onMove) => onMove());
});
const milk = { ...butter, id: 3, name: 'Mleko', names: ['Mleko', 'Mleko UHT'], aisle: 'nabial-i-jajka', unit: 'ml' as const };
const atHome = (product: ProductDTO, more: object = {}) => ({
  product: { id: product.id, name: product.name, aisle: product.aisle, unit: product.unit, remind: false, shows_at_home: true, pack_size: product.pack_size },
  fresh: 600, frozen: 0, since: '2026-12-01', expires_on: null, last_bought_on: '2026-12-01', meals: [], ...more,
});
const onList = {
  id: 'r1', product: { id: 1, name: 'Mąka', aisle: 'do-pieczenia', unit: 'g', pack_size: 1000 }, amount: null, packs: 3, pack_size: 1000, unit: 'g',
  needed_amount: 0, loose: {}, meals: [], checked_at: null, needed_on: null, ask_pack: false,
};
const openCard = async (product: OpenedProduct) => {
  await open(<ProductCard />);
  act(() => openProduct(product));
  await settle(0);
};
const stepper = () => all('AmountStepper')[0];

describe('the card at home', () => {
  beforeEach(() => {
    server['/home'] = [atHome(flour)];
    jest.mocked(api.post).mockResolvedValue({ id: 1 });
  });

  it('saves a few quick steps as one change, with the day it was bought', async () => {
    await openCard({ from: 'home', productId: 1 });
    expect(stepper().amount).toEqual({ count: 600, unit: 'g' });
    act(() => stepper().onChange({ count: 550, unit: 'g' }));
    act(() => stepper().onChange({ count: 500, unit: 'g' }));
    expect(stepper().amount.count).toBe(500);
    expect(api.post).not.toHaveBeenCalled();
    await settle();
    expect(api.post).toHaveBeenCalledTimes(1);
    expect(api.post).toHaveBeenCalledWith('/home/1/actions', expect.objectContaining({ kind: 'set', amount: 500, unit: 'g', since: '2026-12-01' }));
  });

  it('saves the last step also when it is closed at once', async () => {
    await openCard({ from: 'home', productId: 1 });
    act(() => stepper().onChange({ count: 500, unit: 'g' }));
    act(() => app.update(<QueryClientProvider client={queryClient}>{null}</QueryClientProvider>));
    await settle(0);
    expect(api.post).toHaveBeenCalledWith('/home/1/actions', expect.objectContaining({ amount: 500 }));
  });

  it('says that there is none, and brings back what there was', async () => {
    jest.mocked(api.post).mockReturnValue(new Promise(() => {}));
    await openCard({ from: 'home', productId: 1 });
    act(() => option('Nie ma').onPress());
    await settle(0);
    expect(option('Nie ma').isChosen).toBe(true);
    act(() => option('Nie ma').onPress());
    await settle(0);
    expect(stepper().amount).toEqual({ count: 600, unit: 'g' });
  });

  const sent = () => jest.mocked(api.post).mock.calls.map(([, action]) => action);

  it('is in the freezer at once, also without a connection', async () => {
    await openCard({ from: 'home', productId: 1 });
    onlineManager.setOnline(false);
    act(() => option('Zamroź').onPress());
    await act(async () => all('BigButton').find(({ text }) => text === 'Zamroź')!.onPress());
    await settle(0);
    expect([stepper().amount.count, option('Wyjmij z zamrażarki')]).toEqual([600, expect.anything()]);
    onlineManager.setOnline(true);
    await settle();
    // What only the phone needs stays on the phone.
    expect(sent()).toEqual([{ kind: 'move', frozen: true, request_id: expect.any(String), at: expect.any(String) }]);
  });

  it('asks how much goes to the freezer, with all of it chosen', async () => {
    await openCard({ from: 'home', productId: 1 });
    act(() => option('Zamroź').onPress());
    expect(stepper().amount).toEqual({ count: 600, unit: 'g' });
    act(() => stepper().onChange({ count: 200, unit: 'g' }));
    await act(async () => all('BigButton').find(({ text }) => text === 'Zamroź')!.onPress());
    await settle();
    expect(sent()).toEqual([expect.objectContaining({ kind: 'move', frozen: true, amount: 200 })]);
  });

  it('freezes what was corrected a moment ago, one after the other', async () => {
    server['/home'] = [atHome(flour, { frozen: 200 })];
    await openCard({ from: 'home', productId: 1 });
    onlineManager.setOnline(false);
    act(() => stepper().onChange({ count: 550, unit: 'g' }));
    act(() => option('Zamroź').onPress());
    await act(async () => all('BigButton').find(({ text }) => text === 'Zamroź')!.onPress());
    await settle(0);
    expect(stepper().amount.count).toBe(750);
    onlineManager.setOnline(true);
    await settle();
    expect(sent()).toEqual([expect.objectContaining({ kind: 'set', amount: 550 }), expect.objectContaining({ kind: 'move', frozen: true })]);
  });

  it('comes back with the screen it was left for', async () => {
    await openCard({ from: 'home', productId: 1, isFrozen: true });
    act(() => all('TopButton')[0].onPress());
    act(() => option('Ustawienia').onPress());
    expect(mockRouter.push).toHaveBeenCalledWith('/product/1/settings');
    expect(options()).toEqual([]);

    goTo(settingsAbove);
    expect(options()).toEqual([]);
    goTo(tabs);
    expect(options()).not.toEqual([]);
  });

  it.each<OpenedProduct>([
    { from: 'home', productId: 1 },
    { from: 'list', rowId: 'r1' },
    { from: 'recipe', productId: 1, recipeId: 1, ingredientId: 1 },
  ])('comes back without its menu, opened from $from', async (product) => {
    server['/list_items'] = [onList];
    await openCard(product);
    act(() => all('TopButton')[0].onPress());
    act(() => option('Historia').onPress());
    goTo(settingsAbove);
    goTo(tabs);
    await settle(0);
    expect([all('TopButton')[0].label, option('Historia')]).toEqual(['Więcej', undefined]);
  });

  it('says how much the touched line of a recipe needs, also when the product is there twice', async () => {
    const [cake] = [recipe(1, 'Ciasto', 1)];
    server['/recipes'] = [{ ...cake, ingredients: [{ ...cake.ingredients[0], quantity: 50 }, { ...cake.ingredients[0], id: 2, quantity: 200 }] }];
    server['/home'] = [];
    await openCard({ from: 'recipe', productId: 1, recipeId: 1, ingredientId: 2 });
    expect(words()).toContain('200\u00a0g');
  });

  it('puts back the same row of the List that it took off', async () => {
    server['/list_items'] = [{ ...onList, from_menu: true, needed_amount: 2400 }];
    await openCard({ from: 'home', productId: 1 });
    server['/list_items'] = [];
    await act(async () => option('Na Liście').onPress());
    await settle();
    jest.mocked(api.post).mockReturnValue(new Promise(() => {}));
    await act(async () => option('Na Listę').onPress());
    await settle(0);
    expect(option('Na Liście')).toBeDefined();
    expect(jest.mocked(api.post).mock.calls).toEqual([['/list_items/r1/restore']]);
  });

  it('leaves the number that is being written before the amount changes in another way', async () => {
    const dismiss = jest.spyOn(Keyboard, 'dismiss');
    await openCard({ from: 'home', productId: 1 });
    act(() => option('Nie ma').onPress());
    expect(dismiss).toHaveBeenCalledTimes(1);
    act(() => option('Nie ma').onPress());
    act(() => option('Zamroź').onPress());
    await act(async () => all('BigButton').find(({ text }) => text === 'Zamroź')!.onPress());
    expect(dismiss).toHaveBeenCalledTimes(3);
  });

  it('closes when something else changes the screen', async () => {
    await openCard({ from: 'home', productId: 1 });
    goTo(settingsAbove);
    expect(options()).toEqual([]);
  });

  it('keeps the rest when what is at home could not be loaded', async () => {
    server['/home'] = new Error('No connection');
    await openCard({ from: 'home', productId: 1 });
    expect(failing()).toEqual(['Nie udało się sprawdzić, ile tego jest']);
    expect(words()).toContain('Mąka');
  });
});

describe('the card on the List', () => {
  beforeEach(() => { server['/list_items'] = [onList]; });

  it('changes the packages of the row', async () => {
    await openCard({ from: 'list', rowId: 'r1' });
    expect(stepper().amount).toEqual({ count: 3, unit: 'op.', pack: { count: 1, unit: 'kg' } });
    act(() => stepper().onChange({ ...stepper().amount, count: 2.4 }));
    expect(stepper().amount.count).toBe(2);
  });

  it('works for something that the server has not heard about', async () => {
    server['/list_items'] = [{ ...onList, product: { ...onList.product, id: null } }];
    await openCard({ from: 'list', rowId: 'r1' });
    expect(stepper()).toBeDefined();
    expect(all('TopButton')).toEqual([]);
  });

  it.each([
    ['a name alone', {}, { count: 1, unit: 'op.' }, { packs: 2 }],
    ['what the dishes need', { needed_amount: 240 }, { count: 240, unit: 'g' }, { amount: 2, unit: 'g' }],
  ])('says the number of the List for %s and saves it only once it is changed', async (_, quantity, amount, sent) => {
    server['/list_items'] = [{ ...onList, product: { ...onList.product, pack_size: null }, packs: null, pack_size: null, ...quantity }];
    await openCard({ from: 'list', rowId: 'r1' });
    expect([stepper().amount, option('Opakowanie').value]).toEqual([amount, 'Podaj wielkość']);
    await settle();
    expect(api.patch).not.toHaveBeenCalled();

    act(() => stepper().onChange({ ...amount, count: 2 }));
    await settle();
    expect(api.patch).toHaveBeenCalledWith('/list_items/r1', { ...sent, at: expect.any(String) });
  });

  it('asks for the amount of what the dishes need only in a measure of the kitchen', async () => {
    server['/list_items'] = [{ ...onList, product: { ...onList.product, pack_size: null }, packs: null, pack_size: null, loose: { pęczek: 1 } }];
    await openCard({ from: 'list', rowId: 'r1' });
    expect(stepper()).toBeUndefined();
    expect(words()).toContain('Podaj ilość');
  });

  it.each([
    ['two usual packages', { packs: 2 }, 2],
    ['the name alone', { packs: null }, 1],
    ['what the dishes need', { packs: null, needed_amount: 2200 }, 3],
  ])('says as much as the List about %s', async (_, quantity, count) => {
    server['/list_items'] = [{ ...onList, pack_size: null, ...quantity }];
    await openCard({ from: 'list', rowId: 'r1' });
    expect(stepper().amount).toEqual({ count, unit: 'op.', pack: { count: 1, unit: 'kg' } });
    expect(option('Opakowanie').value).toBe('1\u00a0kg');

    act(() => stepper().onChange({ ...stepper().amount, count: 5 }));
    await settle();
    // The usual size stays the usual one, also when it changes later.
    expect(api.patch).toHaveBeenCalledWith('/list_items/r1', { packs: 5, at: expect.any(String) });
  });

  it.each([
    ['what the dishes need', { needed_amount: 1200 }, { count: 500, unit: 'g' }, { packs: 3, pack_size: 500, unit: 'g' }],
    ['written kilograms', { amount: 1500 }, { count: 400, unit: 'g' }, { packs: 4, pack_size: 400, unit: 'g' }],
    ['packages counted for the dishes', { packs: 3, pack_size: 500, needed_amount: 1200 }, { count: 250, unit: 'g' }, { packs: 5, pack_size: 250, unit: 'g' }],
    ['packages that somebody chose', { packs: 4, pack_size: 500, needed_amount: 1200 }, { count: 250, unit: 'g' }, { packs: 4, pack_size: 250, unit: 'g' }],
    ['the name alone', {}, { count: 500, unit: 'g' }, { packs: 1, pack_size: 500, unit: 'g' }],
    ['eggs for the dishes', { amount: 12, unit: 'szt.' }, { count: 10, unit: 'szt.' }, { amount: 20, unit: 'szt.' }],
  ])('counts packages of another size for %s', async (_, quantity, size, sent) => {
    const { unit = 'g' } = quantity as { unit?: string };
    server['/list_items'] = [{ ...onList, product: { ...onList.product, unit, pack_size: null }, packs: null, pack_size: null, needed_amount: null, ...quantity }];
    await openCard({ from: 'list', rowId: 'r1' });
    act(() => option('Opakowanie').onPress());
    act(() => stepper().onChange(size));
    act(() => all('BigButton').find(({ text }) => text === 'Zapisz')!.onPress());
    await settle();
    expect(api.patch).toHaveBeenCalledWith('/list_items/r1', { ...sent, at: expect.any(String) });
  });

  it('goes away with its row', async () => {
    await openCard({ from: 'list', rowId: 'r1' });
    await act(async () => option('Usuń z Listy').onPress());
    await settle();
    expect(options()).toEqual([]);
    expect(mockShowMessage).not.toHaveBeenCalled();
  });

  it('says why it goes away when somebody else has deleted its row', async () => {
    await openCard({ from: 'list', rowId: 'r1' });
    act(() => { queryClient.setQueryData(keys.list, []); });
    await settle(0);
    expect(options()).toEqual([]);
    expect(mockShowMessage.mock.calls).toEqual([[{ text: 'Tego już nie ma. Możliwe, że ktoś z domu to usunął.' }]]);
  });
});

describe('the home', () => {
  const shown = () => all('Swipe').map(({ children }) => (children.props.accessibilityLabel as string).replaceAll('\u00a0', ' '));

  it('has the aisles of the shop and the freezer, with what cannot be counted too', async () => {
    server['/home'] = [atHome(milk, { fresh: 1500 }), atHome(flour, { frozen: 200 }), atHome(butter, { fresh: null })];
    await open(<HomeScreen />);
    expect(words()).toEqual(expect.arrayContaining(['Do pieczenia', 'Zamrażarka']));
    expect(shown()).toEqual(['Masło', 'Mąka, 600 g', 'Mleko, 1.5 l', 'Mąka, 200 g']);
  });

  it('draws only the rows near the screen, and finds the others', async () => {
    const many = Array.from({ length: 200 }, (_, index) => ({ ...milk, id: index + 10, name: `Mleko ${index + 100}`, names: [`Mleko ${index + 100}`] }));
    server['/products'] = many;
    server['/home'] = [...many.map((product) => atHome(product)), atHome(flour, { fresh: 0, frozen: 200 })];
    await open(<HomeScreen />);
    expect(shown()[0]).toBe('Mleko 100, 600 ml');
    expect(shown().length).toBeLessThan(80);
    expect(words()).not.toContain('Zamrażarka');
    act(() => all('GlassField')[0].onChange('299'));
    expect(shown()).toEqual(['Mleko 299, 600 ml']);
  });

  it('says that nothing is left with a swipe to the left, and puts it on the List with one to the right', async () => {
    server['/home'] = [atHome(milk, { fresh: 1500 })];
    jest.mocked(api.post).mockResolvedValue({ id: 1 });
    await open(<HomeScreen />);
    const { left, right } = all('Swipe')[0];
    act(() => right[0].onPress());
    act(() => left[0].onPress());
    await settle();
    const sent = jest.mocked(api.post).mock.calls.map(([path, body]) => [path, (body as { amount?: number }).amount]);
    expect(sent).toEqual([['/home/3/actions', 0], ['/list_items', undefined]]);
    expect(mockShowMessage).not.toHaveBeenCalled();
  });

  it('finds by another name and offers to add what is not there', async () => {
    server['/products'] = [flour, butter, milk];
    server['/home'] = [atHome(milk), atHome(flour)];
    await open(<HomeScreen />);
    act(() => all('GlassField')[0].onChange('uht'));
    expect(shown()).toEqual(['Mleko, 600 ml']);
    act(() => all('GlassField')[0].onChange('trufle'));
    expect(all('Empty')[0].text).toBe('Nie ma „trufle”');
    act(() => all('BigButton')[0].onPress());
    expect(mockRouter.push).toHaveBeenCalledWith('/add-item?where=home&text=trufle');
  });

  it('is not called empty before it is known', async () => {
    delete server['/home'];
    await open(<HomeScreen />);
    expect([failing(), all('Empty')]).toEqual([['Nie udało się wczytać tego, co jest w domu'], []]);
  });
});

describe('a product that is gone', () => {
  beforeEach(() => { server['/products'] = [butter]; });

  it('leads to the one it was merged into and does not offer to bring it back', async () => {
    server['/products/1'] = butter;
    await open(<SettingsScreen />);
    expect([all('Empty')[0].text, all('BigButton')[0].text]).toEqual(['Połączono z: Masło', 'Pokaż produkt']);
    act(() => all('BigButton')[0].onPress());
    expect(mockRouter.replace).toHaveBeenCalledWith('/product/2/settings');
  });

  it('can come back after it was deleted', async () => {
    server['/products/1'] = notFound;
    await open(<SettingsScreen />);
    expect([all('Empty')[0].text, all('BigButton')[0].text]).toEqual(['Tego produktu już nie ma', 'Przywróć produkt']);
    jest.mocked(api.post).mockResolvedValue(flour);
    await act(async () => all('BigButton')[0].onPress());
    expect(api.post).toHaveBeenCalledWith('/products/1/restore');
  });

  it('offers nothing before it knows which of them it is', async () => {
    server['/products/1'] = new Error('No connection');
    await open(<HistoryScreen />);
    expect([all('Empty'), failing()]).toEqual([[], ['Nie udało się wczytać produktu']]);
  });
});

describe('settings', () => {
  const units = () => all('Chips')[0]!;
  const chooseUnit = (unit: string) => act(async () => units().onChoose(unit));

  it('changes the unit at once, and the size of the pack goes away with it', async () => {
    let answer!: (product: ProductDTO) => void;
    jest.mocked(api.patch).mockReturnValue(new Promise((done) => { answer = done as never; }));
    await open(<SettingsScreen />);
    expect([units().chosen, valueOf('Opakowanie')]).toEqual(['g', '1\u00a0kg']);

    await chooseUnit('szt.');
    await settle(0);
    expect(api.patch).toHaveBeenCalledWith('/products/1', { unit: 'szt.', pack_size: null });
    expect([units().chosen, valueOf('Opakowanie')]).toEqual(['szt.', 'Podaj wielkość']);

    server['/products'] = [{ ...flour, unit: 'szt.', pack_size: null }, butter];
    await act(async () => answer(flour));
    await settle();
    expect(units().chosen).toBe('szt.');
  });

  it('gives back what was there and says what was not saved', async () => {
    jest.mocked(api.patch).mockRejectedValue(new ApiError(500, {}));
    await open(<SettingsScreen />);
    await chooseUnit('ml');
    await settle();
    expect(units().chosen).toBe('g');
    expect(mockShowMessage.mock.calls[0][0].text).toMatch(/^Nie zapisano: Jednostka\. /);
  });

  it('shows two quick changes together', async () => {
    jest.mocked(api.patch).mockReturnValue(new Promise(() => {}));
    await open(<SettingsScreen />);
    await act(async () => row('Przypomnij o zakupie').onPress());
    await act(async () => row('Zawsze jest').onPress());
    await settle(0);
    expect([row('Przypomnij o zakupie').isOn, row('Zawsze jest').isOn]).toEqual([true, true]);
  });

  it('lets what is not food be shown at home', async () => {
    server['/products'] = [{ ...flour, shows_at_home: false }, butter];
    await open(<SettingsScreen />);
    expect(row('Pokazuj w domu').isOn).toBe(false);
    await act(async () => row('Pokazuj w domu').onPress());
    expect(api.patch).toHaveBeenCalledWith('/products/1', { shows_at_home: true });
  });

  it('has every recipe with the product, not only the planned ones', async () => {
    server['/recipes'] = ['Naleśniki', 'Placki', 'Gofry', 'Ciasto', 'Bułki'].map((name, index) => recipe(index + 1, name, 1)).concat(recipe(6, 'Tosty', 2));
    await open(<SettingsScreen />);
    expect([row('Naleśniki'), row('Ciasto'), row('Tosty')].map(Boolean)).toEqual([true, false, false]);
    act(() => all('LineRow').find(({ label }) => label.startsWith('Pokaż wszystkie'))!.onPress());
    expect([row('Ciasto'), row('Tosty')].map(Boolean)).toEqual([true, false]);
    act(() => row('Placki').onPress());
    expect(mockRouter.push).toHaveBeenCalledWith('/recipe/2');
  });

  it('refuses a name that another product has', async () => {
    await open(<SettingsScreen />);
    act(() => labelled('Nazwa, Mąka').onPress());
    act(() => app.root.findAll(({ props }) => !!props.onChangeText)[0]!.props.onChangeText('masło'));
    act(() => all('BigButton')[0].onPress());
    expect(api.patch).not.toHaveBeenCalled();
    expect(all('ErrorLine')[0].children).toBe('Taki produkt już jest');
  });

  it('stays as it was until the deleted product is left', async () => {
    jest.mocked(api.delete).mockImplementation(async () => {
      await new Promise((done) => setTimeout(done, 50));
      server['/products'] = [butter];
      return null as never;
    });
    await open(<SettingsScreen />);
    await act(async () => option('Usuń produkt').onPress());
    await settle();
    expect(queryClient.getQueryData(keys.products)).toEqual([butter]);
    expect(all('Empty')).toEqual([]);
    expect(option('Usuń produkt')).toBeDefined();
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
    expect([failing(), all('Empty')]).toEqual([['Nie udało się wczytać historii'], []]);
    act(() => app.unmount());
    queryClient.clear();

    server['/products/1/movements'] = [];
    await open(<HistoryScreen />);
    expect([failing(), all('Empty')[0].text]).toEqual([[], 'Nic tu jeszcze nie ma']);
  });

  it('says what came and what went away', async () => {
    const meal = { id: 1, name: 'Naleśniki', date: '2026-12-04', category: 'dinner', recipe_id: 7 };
    server['/products/1/movements'] = [
      movement,
      { ...movement, id: 6, kind: 'cook', amount: null, unit: null, label: '0.5 pęczek', meal },
      { ...movement, id: 7, kind: 'set', amount: 0 },
    ];
    await open(<HistoryScreen />);
    expect(words().map((text) => text.replaceAll('\u00a0', ' ')).slice(2)).toEqual(['Dziś', 'Zakup', '+500 g', 'Naleśniki', 'pół pęczka', 'Nie ma']);
    act(() => labelled('Naleśniki').onPress());
    expect(options().map((one) => one.name)).toEqual(['Przepis', 'Cofnij']);
  });

  it('hides an undone entry at once and shows it again when that fails', async () => {
    server['/products/1/movements'] = [movement];
    let refuse!: (error: Error) => void;
    jest.mocked(api.put).mockReturnValue(new Promise((_, fail) => { refuse = fail; }));
    await open(<HistoryScreen />);
    act(() => labelled('Zakup').onPress());
    act(() => option('Cofnij').onPress());
    expect(labelled('Zakup')).toBeUndefined();

    await act(async () => refuse(new ApiError(500, {})));
    expect(labelled('Zakup')).toBeDefined();
    expect(mockShowMessage.mock.calls[0][0].text).toMatch(/^Nie cofnięto zmiany\. /);
  });
});

describe('an undone entry of the history', () => {
  it('comes back when somebody else brings it back', async () => {
    const movement = {
      id: 5, request_id: null, kind: 'purchase', amount: 500, unit: 'g', occurred_at: '2026-12-04T10:00:00.000Z', since: null,
      by_hand: false, frozen: false, undone: false, label: null, user: null, meal: null,
    };
    server['/products/1/movements'] = [movement];
    jest.mocked(api.put).mockResolvedValue({ ...movement, undone: true });
    await open(<HistoryScreen />);
    server['/products/1/movements'] = [];
    act(() => labelled('Zakup').onPress());
    act(() => option('Cofnij').onPress());
    await settle();
    expect(labelled('Zakup')).toBeUndefined();

    server['/products/1/movements'] = [movement];
    void queryClient.invalidateQueries();
    await settle();
    expect(labelled('Zakup')).toBeDefined();
  });
});

describe('merging', () => {
  const search = (query: string) => act(async () => all('GlassField')[0].onChange(query));
  const other = () => app.root.findAll(({ props }) => props.accessibilityState?.busy !== undefined && !!props.onPress)[0]?.props;

  it('says what was not found', async () => {
    await open(<MergeScreen />);
    expect(all('Empty')).toEqual([]);
    await search('Trufle');
    expect(all('Empty')[0].text).toBe('Nie ma „Trufle”');
  });

  it('does not say that there is no such product before the products are here', async () => {
    delete server['/products'];
    await open(<MergeScreen />);
    await search('Masło');
    expect([all('Empty'), failing()]).toEqual([[], ['Nie udało się wczytać produktów']]);
  });

  it('merges once, also after a second touch, and leaves an earlier closed screen alone', async () => {
    let answer!: (product: ProductDTO) => void;
    jest.mocked(api.post).mockReturnValue(new Promise((done) => { answer = done as never; }));
    await open(<MergeScreen />);
    await search('Masło');
    const { onPress } = other();
    await act(async () => { onPress(); onPress(); });
    expect(api.post).toHaveBeenCalledTimes(1);

    mockIsFocused = false;
    await act(async () => answer(flour));
    await settle();
    expect(mockRouter.back).not.toHaveBeenCalled();
    expect(mockShowMessage.mock.calls[0][0].text).toBe('Połączono z: Masło');
  });

  it('shows the settings of the one that stays', async () => {
    jest.mocked(api.post).mockResolvedValue(butter);
    await open(<MergeScreen />);
    await search('Masło');
    await act(async () => other().onPress());
    await settle();
    expect(mockRouter.back).toHaveBeenCalledTimes(1);
    expect(mockRouter.replace).toHaveBeenCalledWith('/product/2/settings');
    expect(mockShowMessage.mock.calls[0][0]).toMatchObject({ text: 'Połączono z: Mąka', path: '/product/2/settings' });
  });
});
