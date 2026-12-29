/// <reference types="jest" />
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useEffect, type ReactNode } from 'react';
import { act, create, type ReactTestRenderer } from 'react-test-renderer';
import { isDeepEqual } from 'remeda';
import ShoppingScreen from '@/app/(app)/shopping/index';
import { api } from '@/lib/api';
import { ApiError } from '@/lib/errors';
import { useMessage } from '@/lib/message';

const mockRouter = { dismissTo: jest.fn() };
let mockIsFocused = true;
jest.mock('@/lib/api', () => ({ api: { get: jest.fn(), post: jest.fn(), put: jest.fn() } }));
jest.mock('expo-router', () => ({
  router: { dismissTo: (to: string) => mockRouter.dismissTo(to) },
  useNavigation: () => ({ isFocused: () => mockIsFocused }),
  usePathname: () => '/shopping',
}));
const mockWords = { t: (key: string) => key, i18n: { language: 'pl' } };
jest.mock('react-i18next', () => ({ useTranslation: () => mockWords }));
jest.mock('@/i18n/error-messages', () => ({ errorMessage: () => 'why' }));
jest.mock('@/hooks/use-aisles', () => ({ useAisles: () => [{ id: 'inne', name: 'Inne' }], useAreAislesKnown: () => true }));
jest.mock('@/components/native/empty-tile', () => ({ DoneTile: 'DoneTile' }));
jest.mock('@/components/native/states', () => ({ Pending: 'Pending' }));
jest.mock('@/components/native/glass-touch', () => ({ GlassTouch: 'Touch' }));
jest.mock('@/components/native/touch', () => ({ Touch: 'Touch' }));
jest.mock('@/components/shopping/shopping-row', () => ({ ShoppingRow: 'ShoppingRow', ShoppingSkeleton: 'ShoppingSkeleton' }));
jest.mock('@/components/shopping/until', () => ({ Until: 'Until' }));
jest.mock('@/components/ui/bars', () => ({ BackButton: 'BackButton', useTabsBottom: () => 20 }));
jest.mock('@/components/ui/empty', () => ({ Empty: 'Empty' }));
jest.mock('@/components/ui/footer', () => ({ Footer: 'View', useFooterHeight: () => 76 }));
jest.mock('@/components/native/glass', () => ({ Glass: 'Glass' }));
jest.mock('@/components/ui/options', () => ({ BigButton: 'BigButton' }));
const mockScroll = { scrolled: { get: () => 0 } };
type HeaderProps = { right?: ReactNode };
jest.mock('@/components/ui/page', () => ({
  PageHeader: ({ right }: HeaderProps) => right,
  usePageScroll: () => mockScroll,
  usePageTop: () => 100,
}));
jest.mock('@/components/ui/sheet-title', () => ({ SheetTitle: 'SheetTitle' }));
type SheetProps = { isOpen: boolean; children: ReactNode };
jest.mock('@/components/ui/sheet', () => ({ BottomSheet: ({ isOpen, children }: SheetProps) => (isOpen ? children : null) }));

const flour = {
  product: { id: 1, name: 'Mąka', aisle: 'inne', unit: 'g', pack_size: 500 },
  needed: 400, meals: [{ id: 5, name: 'Pizza', date: '2026-12-06', needed: [] }],
};
const toBuy = { ...flour, unit: 'g', packs: 1, amount: null, pack_size: 500, needed_amount: 400, loose: {} };
const sugar = { ...toBuy, product: { ...flour.product, id: 2, name: 'Cukier' } };
const toCheck = { ...flour, frozen: false, amount: 100, since: null, reminder: false };
const preview = (changes: object = {}) => ({
  last_planned_date: '2026-12-10', check: { review: [], spices: [], have: [] }, buy: [], covered: [], ...changes,
});

let client: QueryClient;
let app: ReactTestRenderer;
let message: string | undefined;
function Message() {
  const text = useMessage()?.text;
  useEffect(() => {
    message = text;
  });
  return null;
}
const all = (name: string) => app.root.findAll(({ type }) => String(type) === name);
const only = (name: string) => all(name)[0]?.props;
const names = () => all('ShoppingRow').map(({ props }) => props.line.product.name);
const wait = (time = 10) => act(async () => { await jest.advanceTimersByTimeAsync(time); });
const open = async () => {
  act(() => { app = create(<QueryClientProvider client={client}><ShoppingScreen /><Message /></QueryClientProvider>); });
  await wait();
};

beforeEach(() => {
  jest.useFakeTimers({ now: new Date('2026-12-04T17:00:00.000Z') });
  jest.clearAllMocks();
  mockIsFocused = true;
  jest.mocked(api.get).mockImplementation(async (path) => (path.startsWith('/meals') ? [{ id: 5, date: '2026-12-10' }] : path === '/list_items' ? [] : {}) as never);
  jest.mocked(api.put).mockResolvedValue({ id: 'x', undone: false } as never);
  client = new QueryClient({
    defaultOptions: { queries: { gcTime: Infinity, retry: false }, mutations: { networkMode: 'always' } },
  });
});
afterEach(() => {
  act(() => app.unmount());
  client.clear();
  jest.useRealTimers();
});

it('keeps the days and a quiet button while the shopping is counted', async () => {
  jest.mocked(api.post).mockReturnValue(new Promise(() => {}));
  await open();
  expect(all('Touch')).toHaveLength(1);
  expect(only('Pending')).toMatchObject({ what: 'not_loaded', skeleton: expect.anything() });
  expect(only('BigButton')).toMatchObject({ text: 'add', isOff: true });
});

it('lets another day be chosen after a failure', async () => {
  jest.mocked(api.post).mockRejectedValue(new ApiError(500, {}));
  await open();
  expect(only('Pending').query.error).toBeInstanceOf(ApiError);
  act(() => only('Touch').onPress());
  jest.mocked(api.post).mockResolvedValue(preview({ buy: [toBuy] }));
  act(() => only('Until').onChange('2026-12-06'));
  await wait(1000);
  expect(all('Until')).toHaveLength(0);
  expect(api.post).toHaveBeenLastCalledWith('/shopping/preview', { until: '2026-12-06', answers: [] }, expect.anything());
  expect(names()).toEqual(['Mąka']);
});

it('shows what is missing and what is at home on one screen', async () => {
  jest.mocked(api.post).mockResolvedValue(preview({ check: { review: [toCheck], spices: [], have: [] }, buy: [sugar] }));
  await open();
  expect(names()).toEqual(['Cukier', 'Mąka']);
  expect(all('DoneTile')).toHaveLength(0);
  expect(only('BigButton').isOff).toBe(false);
});

it('has nothing to save when everything is at home, until something is corrected', async () => {
  jest.mocked(api.post).mockResolvedValue(preview({ check: { review: [toCheck], spices: [], have: [] } }));
  await open();
  expect(all('DoneTile')).toHaveLength(1);
  expect(only('BigButton').isOff).toBe(true);
  act(() => only('ShoppingRow').onHome(only('ShoppingRow').line, 50));
  await wait();
  expect(only('BigButton').isOff).toBe(false);
});

it('gives the other rows the same as before when one is ticked', async () => {
  jest.mocked(api.post).mockResolvedValue(preview({ buy: [toBuy, sugar] }));
  await open();
  const [first, before] = all('ShoppingRow').map(({ props }) => props);
  act(() => first.onToggle(first.line));
  await wait();
  const [ticked, after] = all('ShoppingRow').map(({ props }) => props);
  expect(ticked.line.isChosen).toBe(false);
  expect(isDeepEqual(before, after)).toBe(true);
});

it('tells days without meals from an empty Menu', async () => {
  jest.mocked(api.post).mockResolvedValue(preview());
  await open();
  await act(async () => {
    client.setQueryData(['shopping-draft'], (draft: object) => ({ ...draft, until: '2026-12-06' }));
  });
  await wait();
  expect(only('Empty').text).toBe('no_meals');
  expect(all('Touch')).toHaveLength(1);
  act(() => app.unmount());

  client.clear();
  jest.mocked(api.get).mockResolvedValue([]);
  jest.mocked(api.post).mockResolvedValue(preview({ last_planned_date: null }));
  await open();
  expect(only('Empty').text).toBe('nothing_planned');
  expect(all('Touch')).toHaveLength(0);
});

describe('"Dodaj na Listę"', () => {
  beforeEach(async () => {
    jest.mocked(api.post).mockResolvedValue(preview({ buy: [toBuy] }));
    await open();
  });

  it('sends once, also after two quick touches', async () => {
    const { onPress } = only('BigButton');
    act(() => {
      onPress();
      onPress();
    });
    expect(only('BigButton').isBusy).toBe(true);
    await wait();
    expect(api.put).toHaveBeenCalledTimes(1);
    expect(mockRouter.dismissTo.mock.calls).toEqual([['/groceries']]);
  });

  it('keeps everything and says what was not saved', async () => {
    jest.mocked(api.put).mockRejectedValueOnce(new TypeError('Network request failed'));
    act(() => only('BigButton').onPress());
    await wait();
    expect(message).toBe('not_saved why');
    expect(all('ShoppingRow')).toHaveLength(1);
    expect(only('BigButton').isBusy).toBe(false);
    expect(mockRouter.dismissTo).not.toHaveBeenCalled();
    // The server may have saved it after all, and then counts nothing more to buy.
    jest.mocked(api.post).mockResolvedValue(preview());
    await act(() => client.invalidateQueries({ queryKey: ['api', 'shopping'] }));
    await wait(600);
    expect(only('ShoppingRow').line).toMatchObject({ isNeeded: true });

    act(() => only('BigButton').onPress());
    await wait();
    const [lost, again] = jest.mocked(api.put).mock.calls;
    expect(again).toEqual(lost);
    expect(mockRouter.dismissTo).toHaveBeenCalledTimes(1);
  });

  it('shows what is really chosen after the last correction could not be counted', async () => {
    act(() => only('ShoppingRow').onHome(only('ShoppingRow').line, 50));
    jest.mocked(api.post).mockRejectedValueOnce(new TypeError('Network request failed'));
    act(() => only('BigButton').onPress());
    await wait();
    expect(api.put).not.toHaveBeenCalled();
    act(() => only('ShoppingRow').onToggle(only('ShoppingRow').line));
    await wait();
    expect(only('ShoppingRow').line.isChosen).toBe(false);
  });

  it('does not change on the way out, when the next shopping is already another one', async () => {
    jest.mocked(api.post).mockResolvedValue(preview({ buy: [sugar] }));
    act(() => only('BigButton').onPress());
    await wait();
    expect(mockRouter.dismissTo).toHaveBeenCalledTimes(1);
    expect(names()).toEqual(['Mąka']);
    expect(only('BigButton').isBusy).toBe(true);
  });

  it('takes nobody to the List who has left in the meantime', async () => {
    mockIsFocused = false;
    act(() => only('BigButton').onPress());
    await wait();
    expect(api.put).toHaveBeenCalledTimes(1);
    expect(mockRouter.dismissTo).not.toHaveBeenCalled();
  });
});
