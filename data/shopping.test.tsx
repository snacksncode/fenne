/// <reference types="jest" />
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useEffect } from 'react';
import { act, create, type ReactTestRenderer } from 'react-test-renderer';
import { api } from '@/lib/api';
import { ApiError } from '@/lib/errors';
import { useMessage } from '@/lib/message';
import { keys } from './keys';
import { useSaveShopping, useShopping, useShoppingChanges, type CheckItemDTO } from './shopping';

jest.mock('@/lib/api', () => ({ api: { get: jest.fn(), post: jest.fn(), put: jest.fn(), delete: jest.fn() } }));
jest.mock('react-i18next', () => ({ useTranslation: () => ({ t: (key: string) => key }) }));

const NOW = '2026-12-04T17:00:00.000Z';
const item = (id: number, name: string) => ({
  product: { id, name, aisle: 'inne', unit: 'g' as const, pack_size: 200 },
  needed: 400, last_bought_on: null, meals_since: null, meals: [],
});
const butter: CheckItemDTO = { ...item(1, 'Masło'), frozen: false, amount: 150, since: '2026-12-01', reminder: false };
const buy = (id: number, name: string) => ({
  ...item(id, name), unit: 'g', packs: 2, amount: null, pack_size: 200, needed_amount: 400, loose: {}, at_home: 0, on_list: false,
});
const preview = {
  last_planned_date: '2026-12-10',
  check: { review: [butter, { ...butter, frozen: true, since: null }], spices: [], have: [] },
  buy: [buy(1, 'Masło'), buy(2, 'Mąka'), buy(3, 'Ryż')],
};

type Screen = {
  shopping: ReturnType<typeof useShopping>;
  change: ReturnType<typeof useShoppingChanges>;
  save: ReturnType<typeof useSaveShopping>;
  message: string | undefined;
};
let screen: Screen;
let client: QueryClient;
let app: ReactTestRenderer | undefined;

function ShoppingScreen() {
  const current = { shopping: useShopping(), change: useShoppingChanges(), save: useSaveShopping(), message: useMessage()?.text };
  useEffect(() => {
    screen = current;
  });
  return null;
}
const settle = () => act(async () => { await jest.advanceTimersByTimeAsync(10); });
const run = async (task: () => unknown) => {
  await act(async () => void task());
  await settle();
};
const open = async () => {
  act(() => app?.unmount());
  act(() => { app = create(<QueryClientProvider client={client}><ShoppingScreen /></QueryClientProvider>); });
  await settle();
};
const asked = () => jest.mocked(api.post).mock.calls.map(([, body]) => body);

beforeEach(async () => {
  jest.useFakeTimers({ now: new Date(NOW) });
  jest.clearAllMocks();
  jest.mocked(api.get).mockResolvedValue([]);
  jest.mocked(api.post).mockResolvedValue(preview);
  jest.mocked(api.put).mockImplementation(async (path) => ({ id: path.split('/').at(-1), undone: false }) as never);
  client = new QueryClient({ defaultOptions: { queries: { gcTime: Infinity }, mutations: { networkMode: 'always' } } });
  await open();
});
afterEach(() => {
  act(() => app?.unmount());
  app = undefined;
  client.clear();
  jest.useRealTimers();
});

it('starts with the whole plan, no answers and everything chosen', () => {
  expect(asked()).toEqual([{ until: null, answers: [] }]);
  expect(screen.shopping).toMatchObject({ until: '2026-12-10', canSave: true });
  expect(screen.shopping.check?.review.map(({ answer }) => answer)).toEqual([null, null]);
  expect(screen.shopping.buy?.map(({ isChosen }) => isChosen)).toEqual([true, true, true]);
});

it('shows "Mamy" and "Nie ma" at once, separately for frozen food, and sends them with the next step', async () => {
  await run(() => screen.change.answer(butter, 'have'));
  await run(() => screen.change.answer({ ...butter, frozen: true }, 'gone'));
  expect(screen.shopping.check?.review.map(({ answer }) => answer?.answer)).toEqual(['have', 'gone']);
  expect(asked()).toHaveLength(1);

  await run(() => screen.change.answer(butter, 'gone'));
  await run(() => screen.change.clearAnswer({ ...butter, frozen: true }));
  await open();
  expect(asked()[1]).toEqual({ until: null, answers: [{ product_id: 1, frozen: false, answer: 'gone', at: expect.any(String) }] });
});

it('counts again after a written amount and after another day', async () => {
  await run(() => screen.change.setAmount(butter, 50));
  expect(asked()[1]).toMatchObject({ answers: [{ product_id: 1, answer: 'set', amount: 50, at: expect.any(String) }] });
  expect(screen.shopping.check?.review[0].answer).toMatchObject({ answer: 'set', amount: 50 });

  await run(() => screen.change.setUntil('2026-12-06'));
  expect(asked()[2]).toMatchObject({ until: '2026-12-06', answers: [{ amount: 50 }] });
  expect(screen.shopping.until).toBe('2026-12-06');
});

it('asks without "Mamy w domu", so that the product stays and it can be taken back', async () => {
  await run(() => screen.change.setEnough(2, true));
  await run(() => screen.shopping.count());
  expect(asked().at(-1)).toEqual({ until: null, answers: [] });
  expect(screen.shopping.buy?.[1]).toMatchObject({ isEnough: true, isChosen: false });

  await run(() => screen.change.setEnough(2, false));
  expect(screen.shopping.buy?.[1]).toMatchObject({ isEnough: false, isChosen: true });
});

it('keeps the rows in their places when the other person shops at the same time', async () => {
  const milk = { ...butter, ...item(4, 'Mleko') };
  jest.mocked(api.post).mockResolvedValue({
    ...preview,
    check: { review: [milk], spices: [], have: [{ ...butter, amount: 400 }] },
    buy: [buy(5, 'Sól'), buy(3, 'Ryż'), buy(1, 'Masło')],
  });
  await run(() => screen.shopping.count());
  expect(screen.shopping.check?.review.map(({ product, amount }) => [product.name, amount])).toEqual([
    ['Masło', 400], ['Masło', 150], ['Mleko', 150],
  ]);
  expect(screen.shopping.check?.have).toEqual([]);
  expect(screen.shopping.buy?.map(({ product, isDone, isChosen }) => [product.name, isDone, isChosen])).toEqual([
    ['Masło', false, true], ['Mąka', true, false], ['Ryż', false, true], ['Sól', false, true],
  ]);

  await run(() => screen.save.mutate());
  expect(jest.mocked(api.put).mock.calls[0][1]).toMatchObject({ items: [{ product_id: 5 }, { product_id: 3 }, { product_id: 1 }] });
});

it('starts from the current places when the screen is opened again', async () => {
  jest.mocked(api.post).mockResolvedValue({ ...preview, buy: [buy(3, 'Ryż')] });
  await open();
  expect(screen.shopping.buy?.map(({ product }) => product.name)).toEqual(['Ryż']);
});

it('cannot be saved until the chosen day is counted', async () => {
  jest.mocked(api.post).mockRejectedValue(new Error('No connection'));
  await run(() => screen.change.setUntil('2026-12-06'));
  await act(async () => { await jest.advanceTimersByTimeAsync(60_000); });
  expect(screen.shopping).toMatchObject({ canSave: false, buy: undefined, query: { error: expect.any(Error) } });
});

it('saves the answers and what is still chosen, with the changed quantities', async () => {
  await run(() => screen.change.setChosen(1, false));
  await run(() => screen.change.setEnough(2, true));
  await run(() => screen.change.setBuyQuantity(3, { packs: 5 }));
  expect(screen.shopping.buy).toMatchObject([
    { isChosen: false, isEnough: false }, { isEnough: true }, { isChosen: true, packs: 5, pack_size: 200, amount: null },
  ]);

  await run(() => screen.save.mutate());
  const [path, body] = jest.mocked(api.put).mock.calls[0];
  expect(path).toMatch(/^\/shopping\/runs\/.+/);
  expect(body).toEqual({
    until: null, answers: [{ product_id: 2, answer: 'enough', at: expect.any(String) }], items: [{ product_id: 3, packs: 5 }],
  });
  expect(screen.shopping.buy?.map(({ isChosen, isEnough }) => isChosen && !isEnough)).toEqual([true, true, true]);
});

it('keeps the id until the server answers', async () => {
  jest.mocked(api.put).mockRejectedValueOnce(new TypeError('Network request failed'));
  await run(() => screen.save.mutate());
  await run(() => screen.save.mutate());
  await run(() => screen.save.mutate());
  const [lost, again, next] = jest.mocked(api.put).mock.calls.map(([path]) => path);
  expect(again).toBe(lost);
  expect(next).not.toBe(lost);
});

it('finishes exactly what was sent before anything can be changed', async () => {
  jest.mocked(api.put).mockRejectedValueOnce(new TypeError('Network request failed'));
  await run(() => screen.save.mutate());
  await run(() => screen.change.setChosen(1, false));
  await run(() => screen.change.answer(butter, 'gone'));
  expect(screen.shopping.buy?.[0].isChosen).toBe(true);
  expect(screen.message).toBe('finish_first');
  expect(screen.shopping.isUnfinished).toBe(true);

  // The server had saved it after all, so there is nothing more to buy.
  jest.mocked(api.post).mockResolvedValue({ ...preview, buy: [] });
  await open();
  await run(() => screen.save.mutate());
  const [lost, again] = jest.mocked(api.put).mock.calls;
  expect(again).toEqual(lost);
  await run(() => screen.change.setUntil('2026-12-06'));
  expect(screen.shopping.until).toBe('2026-12-06');
});

it('can be changed after a refusal', async () => {
  jest.mocked(api.put).mockRejectedValueOnce(new ApiError(422, { base: ['invalid'] }));
  await run(() => screen.save.mutate());
  await run(() => screen.change.setChosen(1, false));
  await run(() => screen.save.mutate());
  expect(jest.mocked(api.put).mock.calls[1][1]).toMatchObject({ items: [{ product_id: 2 }, { product_id: 3 }] });
});

it('takes the last answer about a product', async () => {
  await run(() => screen.change.setEnough(1, true));
  await run(() => screen.change.answer(butter, 'gone'));
  expect(screen.shopping.buy?.[0]).toMatchObject({ isEnough: false, isChosen: true });
  await run(() => screen.save.mutate());
  expect(jest.mocked(api.put).mock.calls[0][1]).toMatchObject({
    answers: [{ product_id: 1, answer: 'gone' }], items: [{ product_id: 1 }, { product_id: 2 }, { product_id: 3 }],
  });
});

it('waits for the same evening, but not for the next shopping', async () => {
  await run(() => screen.change.setChosen(1, false));
  jest.setSystemTime(new Date('2026-12-04T22:00:00.000Z'));
  await open();
  expect(screen.shopping.buy?.[0].isChosen).toBe(false);

  jest.setSystemTime(new Date('2026-12-11T17:00:00.000Z'));
  await open();
  expect(screen.shopping.buy?.[0].isChosen).toBe(true);
  expect(client.getQueryData(keys.shoppingDraft)).toMatchObject({ answers: [] });
});

it('tells days without meals from a Menu without any', async () => {
  const nothing = { check: { review: [], spices: [], have: [] }, buy: [] };
  jest.mocked(api.post).mockResolvedValue({ ...nothing, last_planned_date: '2026-12-10' });
  await open();
  expect(screen.shopping.planned).toBe('here');
  await run(() => screen.change.setUntil('2026-12-06'));
  expect(screen.shopping).toMatchObject({ planned: 'later', until: '2026-12-06' });

  jest.mocked(api.post).mockResolvedValue({ ...nothing, last_planned_date: null });
  await run(() => screen.shopping.count());
  expect(screen.shopping.planned).toBe('none');
});

it('counts a meal that needs nothing to buy', async () => {
  jest.mocked(api.get).mockResolvedValue([{ id: 1, date: '2026-12-05' }]);
  jest.mocked(api.post).mockResolvedValue({ last_planned_date: '2026-12-10', check: { review: [], spices: [], have: [] }, buy: [] });
  client.clear();
  await open();
  await run(() => screen.change.setUntil('2026-12-06'));
  expect(screen.shopping.planned).toBe('here');
});

it('knows the last day from the Menu when the shopping cannot be counted', async () => {
  client.clear();
  jest.mocked(api.get).mockResolvedValue([{ id: 1, date: '2026-12-08' }]);
  jest.mocked(api.post).mockRejectedValue(new TypeError('Network request failed'));
  await open();
  expect(screen.shopping).toMatchObject({ until: '2026-12-08', check: undefined, canSave: false });
});

it('does not bring back the previous day while a failed one is tried again', async () => {
  jest.mocked(api.post).mockRejectedValue(new ApiError(422, {}));
  await run(() => screen.change.setUntil('2026-12-06'));
  await act(async () => { await jest.advanceTimersByTimeAsync(60_000); });
  expect(screen.shopping.buy).toBeUndefined();
  jest.mocked(api.post).mockReturnValue(new Promise(() => {}));
  await run(() => screen.shopping.count());
  expect(screen.shopping.query.fetchStatus).toBe('fetching');
  expect(screen.shopping.buy).toBeUndefined();
});
