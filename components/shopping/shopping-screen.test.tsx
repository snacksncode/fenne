/// <reference types="jest" />
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useEffect, type ReactNode } from 'react';
import { act, create, type ReactTestRenderer } from 'react-test-renderer';
import BuyScreen from '@/app/(app)/shopping/buy';
import ShoppingScreen from '@/app/(app)/shopping/index';
import type { PageButton } from '@/components/native/page';
import { api } from '@/lib/api';
import { ApiError } from '@/lib/errors';
import { useMessage } from '@/lib/message';

const mockRouter = { push: jest.fn(), dismissTo: jest.fn() };
let mockIsFocused = true;
const mockPresent = jest.fn();
jest.mock('@/lib/api', () => ({ api: { get: jest.fn(), post: jest.fn(), put: jest.fn() } }));
jest.mock('expo-router', () => ({
  useRouter: () => mockRouter,
  useNavigation: () => ({ isFocused: () => mockIsFocused }),
  usePathname: () => '/shopping',
}));
jest.mock('react-i18next', () => ({ useTranslation: () => ({ t: (key: string) => key, i18n: { language: 'pl' } }) }));
jest.mock('@/i18n/error-messages', () => ({ errorMessage: () => 'why' }));
jest.mock('@/lib/sheet-context', () => ({ useSheets: () => ({ present: mockPresent }) }));
jest.mock('@/hooks/use-aisles', () => ({ useAisles: () => [{ id: 'inne', name: 'Inne' }] }));
jest.mock('@/components/native/button', () => ({ Button: 'Button' }));
jest.mock('@/components/native/row', () => ({ Row: 'Row' }));
jest.mock('@/components/native/section', () => ({
  Section: 'Section', SectionHeader: 'SectionHeader', Placed: ({ children }: { children: ReactNode }) => children,
}));
jest.mock('@/components/native/skeleton', () => ({ SkeletonRows: 'SkeletonRows' }));
jest.mock('@/components/native/states', () => ({ Empty: 'Empty', Pending: 'Pending' }));
jest.mock('@/components/shopping/buy-row', () => ({ BuyRow: 'BuyRow' }));
jest.mock('@/components/shopping/check-row', () => ({ CheckRow: 'CheckRow', CheckSkeleton: 'CheckSkeleton' }));
type ListProps = { data: unknown[]; renderItem: (row: { item: unknown; index: number }) => ReactNode; ListEmptyComponent: ReactNode };
jest.mock('@/components/native/steady-list', () => ({
  SteadyList: ({ data, renderItem, ListEmptyComponent }: ListProps) =>
    data.length ? data.map((item, index) => renderItem({ item, index })) : ListEmptyComponent,
}));
type PageProps = { footer?: ReactNode; children: ReactNode | ((scroll: object, top: number) => ReactNode) };
jest.mock('@/components/native/page', () => ({
  Page: ({ footer, children }: PageProps) => (
    <>
      {typeof children === 'function' ? children({}, 0) : children}
      {footer}
    </>
  ),
  PageTitle: 'PageTitle',
}));

const flour = {
  product: { id: 1, name: 'Mąka', aisle: 'inne', unit: 'g', pack_size: 500 },
  needed: 400, last_bought_on: null, meals_since: null, meals: [{ id: 5, date: '2026-12-06' }],
};
const toBuy = { ...flour, unit: 'g', packs: 1, amount: null, pack_size: 500, needed_amount: 400, loose: {}, at_home: 0, on_list: false };
const toCheck = { ...flour, frozen: false, amount: 100, since: null, reminder: false };
const preview = (changes: object = {}) => ({
  last_planned_date: '2026-12-10', check: { review: [], spices: [], have: [] }, buy: [], ...changes,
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
const page = () => app.root.find(({ props }) => 'buttons' in props && 'title' in props).props as { title: string; buttons: PageButton[] };
const wait = (time = 10) => act(async () => { await jest.advanceTimersByTimeAsync(time); });
const open = async (screen = <ShoppingScreen />) => {
  act(() => { app = create(<QueryClientProvider client={client}>{screen}<Message /></QueryClientProvider>); });
  await wait();
};

beforeEach(() => {
  jest.useFakeTimers({ now: new Date('2026-12-04T17:00:00.000Z') });
  jest.clearAllMocks();
  mockIsFocused = true;
  jest.mocked(api.get).mockImplementation(async (path) => (path.startsWith('/meals') ? [{ id: 5, date: '2026-12-10' }] : {}) as never);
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
  expect(page().buttons).toHaveLength(1);
  expect(only('Pending')).toMatchObject({ what: 'not_loaded', skeleton: expect.anything() });
  expect(only('Button')).toMatchObject({ title: 'next', isDisabled: true });
});

it('lets another day be chosen after a failure', async () => {
  jest.mocked(api.post).mockRejectedValue(new ApiError(500, {}));
  await open();
  expect(only('Pending').query.error).toBeInstanceOf(ApiError);
  page().buttons[0].onPress!();
  expect(mockPresent).toHaveBeenCalledWith('shopping-day');
});

it('starts with the kitchen when there is something to look at', async () => {
  jest.mocked(api.post).mockResolvedValue(preview({ check: { review: [toCheck], spices: [], have: [] }, buy: [toBuy] }));
  await open();
  expect(page().title).toBe('check');
  expect(all('CheckRow')).toHaveLength(1);
  expect(only('Button')).toMatchObject({ title: 'next', isDisabled: false });
});

it('says that there is everything at home, or already on the List', async () => {
  jest.mocked(api.post).mockResolvedValue(preview());
  await open();
  expect(only('Empty').text).toBe('all_at_home');
  expect(page().buttons).toHaveLength(1);
  act(() => app.unmount());

  // Too little at home and nothing to buy: the rest is on the List.
  jest.mocked(api.post).mockResolvedValue(preview({ check: { review: [], spices: [], have: [toCheck] } }));
  await open();
  expect(only('Empty').text).toBe('all_on_list');
});

it('tells days without meals from an empty Menu', async () => {
  jest.mocked(api.post).mockResolvedValue(preview());
  await open();
  await act(async () => {
    client.setQueryData(['shopping-draft'], (draft: object) => ({ ...draft, until: '2026-12-06' }));
  });
  await wait();
  expect(only('Empty').text).toBe('no_meals');
  expect(page().buttons).toHaveLength(1);
  expect(all('Button')).toHaveLength(0);
  act(() => app.unmount());

  client.clear();
  jest.mocked(api.get).mockResolvedValue([]);
  jest.mocked(api.post).mockResolvedValue(preview({ last_planned_date: null }));
  await open();
  expect(only('Empty').text).toBe('nothing_planned');
  expect(page().buttons).toHaveLength(0);
});

it('does not save with the second touch of "Dalej"', async () => {
  jest.mocked(api.post).mockResolvedValue(preview({ buy: [toBuy] }));
  await open(<BuyScreen />);
  await wait(400);
  act(() => only('Button').onPress());
  await wait();
  expect(api.put).not.toHaveBeenCalled();
  expect(only('Button')).toMatchObject({ isLoading: false, isDisabled: false });

  await wait(200);
  act(() => only('Button').onPress());
  await wait();
  expect(api.put).toHaveBeenCalledTimes(1);
});

describe('"Dodaj na Listę"', () => {
  beforeEach(async () => {
    jest.mocked(api.post).mockResolvedValue(preview({ buy: [toBuy] }));
    await open();
  });

  it('sends once, also after two quick touches', async () => {
    const { onPress, title } = only('Button');
    expect(title).toBe('add');
    act(() => {
      onPress();
      onPress();
    });
    expect(only('Button').isLoading).toBe(true);
    await wait();
    expect(api.put).toHaveBeenCalledTimes(1);
    expect(mockRouter.dismissTo.mock.calls).toEqual([['/groceries']]);
  });

  it('keeps everything and says what was not saved', async () => {
    jest.mocked(api.put).mockRejectedValueOnce(new TypeError('Network request failed'));
    act(() => only('Button').onPress());
    await wait();
    expect(message).toBe('not_saved why');
    expect(all('BuyRow')).toHaveLength(1);
    expect(only('Button').isLoading).toBe(false);
    expect(mockRouter.dismissTo).not.toHaveBeenCalled();
    // The server may have saved it after all, and then counts nothing more to buy.
    jest.mocked(api.post).mockResolvedValue(preview());
    await act(() => client.invalidateQueries({ queryKey: ['api', 'shopping'] }));
    await wait();
    expect(only('BuyRow').item).toMatchObject({ isDone: false });

    act(() => only('Button').onPress());
    await wait();
    const [lost, again] = jest.mocked(api.put).mock.calls;
    expect(again).toEqual(lost);
    expect(mockRouter.dismissTo).toHaveBeenCalledTimes(1);
  });

  it('does not go back to the kitchen on the way out, when the next shopping starts with it', async () => {
    await act(async () => {
      client.setQueryData(['shopping-draft'], (draft: object) => ({ ...draft, until: '2026-12-06' }));
    });
    await wait();
    jest.mocked(api.post).mockResolvedValue(preview({ check: { review: [toCheck], spices: [], have: [] } }));
    act(() => only('Button').onPress());
    await wait();
    expect(mockRouter.dismissTo).toHaveBeenCalledTimes(1);
    expect(page().title).toBe('buy');
    expect(only('Button').isLoading).toBe(true);
  });

  it('takes nobody to the List who has left in the meantime', async () => {
    mockIsFocused = false;
    act(() => only('Button').onPress());
    await wait();
    expect(api.put).toHaveBeenCalledTimes(1);
    expect(mockRouter.dismissTo).not.toHaveBeenCalled();
  });
});
