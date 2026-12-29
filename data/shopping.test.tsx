/// <reference types="jest" />
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useEffect } from 'react';
import { act, create, type ReactTestRenderer } from 'react-test-renderer';
import { api } from '@/lib/api';
import { ApiError } from '@/lib/errors';
import { useMessage } from '@/lib/message';
import { keys } from './keys';
import { useSaveShopping, useShopping, useShoppingChanges } from './shopping';
import type { BuyItemDTO, CheckItemDTO, ShoppingPreviewDTO } from './shopping-lines';

jest.mock('@/lib/api', () => ({ api: { get: jest.fn(), post: jest.fn(), put: jest.fn(), delete: jest.fn() } }));
jest.mock('react-i18next', () => ({ useTranslation: () => ({ t: (key: string) => key }) }));

const NOW = '2026-12-04T17:00:00.000Z';
const item = (id: number, name: string) => ({
  product: { id, name, aisle: 'inne', unit: 'g' as const, pack_size: 200 },
  needed: 400,
  meals: [{ id: 9, name: 'Ciasto', date: '2026-12-06', category: 'baking' as const, recipe_id: 1, needed: [{ quantity: 400, unit: 'g' }] }],
});
const atHome = (id: number, name: string, amount: number | null, more: Partial<CheckItemDTO> = {}): CheckItemDTO => ({
  ...item(id, name), frozen: false, amount, since: '2026-12-01', reminder: false, ...more,
});
const buy = (id: number, name: string, more: Partial<BuyItemDTO> = {}): BuyItemDTO => ({
  ...item(id, name), unit: 'g', packs: 2, amount: null, pack_size: 200, needed_amount: 400, loose: {}, ...more,
});
// 150 g of butter in the fridge and as much in the freezer, no flour, and more than enough rice.
const butter = buy(1, 'Masło', { packs: 1, needed_amount: 100 });
const preview: ShoppingPreviewDTO = {
  last_planned_date: '2026-12-10',
  check: { review: [atHome(1, 'Masło', 150), atHome(1, 'Masło', 150, { frozen: true })], spices: [], have: [atHome(3, 'Ryż', 500)] },
  buy: [butter, buy(2, 'Mąka')],
  covered: [],
};

type Screen = {
  shopping: ReturnType<typeof useShopping>;
  change: ReturnType<typeof useShoppingChanges>;
  save: ReturnType<typeof useSaveShopping>;
  message: string | undefined;
};
let screen: Screen;
let onList: object[];
let meals: object[];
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
const asked = () => jest.mocked(api.post).mock.calls.map(([, body]) => body as { until: string | null; answers: object[] });
const line = (id: number) => screen.shopping.items!.find(({ product }) => product.id === id)!;
const answer = (id: number, given: object) => ({ product_id: id, frozen: false, at: expect.any(String), ...given });
/** A few touches in a row are counted together. */
const recount = () => act(async () => { await jest.advanceTimersByTimeAsync(400); });
const saved = () => jest.mocked(api.put).mock.calls[0]![1] as { answers: object[]; items: object[] };

beforeEach(async () => {
  jest.useFakeTimers({ now: new Date(NOW) });
  jest.clearAllMocks();
  jest.mocked(api.get).mockImplementation(async (path) => (path === '/list_items' ? onList : meals) as never);
  onList = [];
  meals = [];
  jest.mocked(api.post).mockResolvedValue(preview);
  jest.mocked(api.put).mockImplementation(async (path) => ({ id: path.split('/').at(-1) }) as never);
  client = new QueryClient({ defaultOptions: { queries: { gcTime: Infinity }, mutations: { networkMode: 'always' } } });
  await open();
});
afterEach(() => {
  act(() => app?.unmount());
  app = undefined;
  client.clear();
  jest.useRealTimers();
});

it('starts with the whole plan, no answers and everything that is missing', () => {
  expect(asked()).toEqual([{ until: null, answers: [] }]);
  expect(screen.shopping).toMatchObject({ until: '2026-12-10', canSave: true, hasAnswers: false });
  expect(screen.shopping.items!.map(({ product, group, atHome, isChosen }) => [product.name, group, atHome, isChosen])).toEqual([
    ['Masło', 'buy', 300, true], ['Mąka', 'buy', 0, true], ['Ryż', 'have', 500, false],
  ]);
});

it('counts a correction at once, and the server counts a few of them together', async () => {
  await run(() => screen.change.setHome(line(2), 100));
  await run(() => screen.change.setHome(line(2), 250));
  expect(line(2)).toMatchObject({ atHome: 250, isChosen: true, buy: { packs: 1, needed_amount: 150 } });
  expect(asked()).toHaveLength(1);
  jest.mocked(api.post).mockResolvedValue({ ...preview, buy: [butter, buy(2, 'Mąka', { packs: 1, needed_amount: 151 })] });
  await recount();
  expect(asked().slice(1)).toEqual([{ until: null, answers: [answer(2, { answer: 'set', amount: 250 })] }]);
  expect(line(2).buy).toMatchObject({ packs: 1, needed_amount: 151 });
});

it('keeps in its place something that turns out to be at home, and lets it be missing again', async () => {
  await run(() => screen.change.setHome(line(2), 400));
  expect(line(2)).toMatchObject({ group: 'buy', isNeeded: false, isChosen: false });
  jest.mocked(api.post).mockResolvedValue({ ...preview, buy: [butter], covered: [atHome(2, 'Mąka', 0)] });
  await recount();
  expect(screen.shopping.items!.map(({ product }) => product.id)).toEqual([1, 2, 3]);
  expect(line(2)).toMatchObject({ group: 'buy', atHome: 400, isChosen: false });
  // After coming back it is there too, among what is at home.
  await open();
  expect(line(2)).toMatchObject({ group: 'have', atHome: 400, isChosen: false });
  await run(() => screen.change.setHome(line(2), 0));
  expect(line(2)).toMatchObject({ isChosen: true, buy: { packs: 2 } });
});

it('corrects fresh food before frozen', async () => {
  await run(() => screen.change.setHome(line(1), 200));
  expect(line(1)).toMatchObject({ home: { fresh: 50, frozen: 150 }, atHome: 200, buy: { packs: 1, needed_amount: 200 } });
  await run(() => screen.change.setHome(line(1), 100));
  expect(line(1)).toMatchObject({ home: { fresh: 0, frozen: 100 }, buy: { packs: 2 } });
});

it('buys what was thought to be at home after a touch, and another one takes that back', async () => {
  await run(() => screen.change.toggle(line(3)));
  expect(line(3)).toMatchObject({ isChosen: true, atHome: 0, buy: { packs: 2 } });
  await recount();
  expect(asked().at(-1)).toMatchObject({ answers: [answer(3, { answer: 'gone' })] });
  await run(() => screen.change.toggle(line(3)));
  expect(line(3)).toMatchObject({ isChosen: false, atHome: 500 });
  await recount();
  expect(asked().at(-1)).toMatchObject({ answers: [] });
});

it('buys also what already waits on the List or is not needed, when somebody wants it', async () => {
  onList = [{ id: 'a', product: item(2, 'Mąka').product, unit: 'g', amount: null, packs: 2, pack_size: 200, checked_at: null, from_menu: true, loose: {} }];
  jest.mocked(api.post).mockResolvedValue({ ...preview, buy: [butter], check: { ...preview.check, have: [atHome(3, 'Ryż', 500), atHome(2, 'Mąka', 50)] } });
  client.clear();
  await open();
  await run(() => screen.change.toggle(line(2)));
  await run(() => screen.change.setBuy(line(3), { packs: 1 }));
  expect([line(2), line(3)]).toMatchObject([{ isChosen: true, buy: { packs: 2 } }, { isChosen: true, atHome: 500, buy: { packs: 1 } }]);
  await run(() => screen.save.mutate());
  expect(saved().items).toEqual([{ product_id: 1 }, { product_id: 2, packs: 2, extra: true }, { product_id: 3, packs: 1, extra: true }]);
});

it('knows that there is some, when nobody knows how much', async () => {
  await run(() => screen.change.setHome(line(2), null));
  expect(line(2)).toMatchObject({ atHome: null, isChosen: false });
  await recount();
  expect(asked().at(-1)).toMatchObject({ answers: [answer(2, { answer: 'have' })] });
});

it('keeps the rows in their places when the other person shops at the same time', async () => {
  jest.mocked(api.post).mockResolvedValue({
    ...preview,
    check: { review: [atHome(4, 'Mleko', 150)], spices: [], have: [atHome(1, 'Masło', 400)] },
    buy: [buy(5, 'Sól'), buy(3, 'Ryż')],
  });
  await run(() => screen.shopping.query.refetch());
  expect(screen.shopping.items!.map(({ product, group, isLate, isChosen }) => [product.name, group, isLate, isChosen])).toEqual([
    ['Masło', 'buy', false, false], ['Mąka', 'buy', false, false], ['Ryż', 'have', false, true], ['Sól', 'buy', true, true], ['Mleko', 'review', true, false],
  ]);
  await run(() => screen.save.mutate());
  expect(saved().items).toEqual([{ product_id: 5 }, { product_id: 3 }]);
});

it('starts from the current places when the screen is opened again', async () => {
  jest.mocked(api.post).mockResolvedValue({ ...preview, buy: [buy(3, 'Ryż')] });
  await open();
  expect(screen.shopping.items!.map(({ product, group }) => [product.name, group])).toEqual([['Ryż', 'buy'], ['Masło', 'review']]);
});

it('stops counting a day that is not looked at any more', async () => {
  jest.mocked(api.post).mockReturnValue(new Promise(() => {}));
  await run(() => screen.change.setUntil('2026-12-06'));
  const isStopped = () => jest.mocked(api.post).mock.lastCall![2]!.aborted;
  const first = jest.mocked(api.post).mock.lastCall![2]!;
  expect(isStopped()).toBe(false);
  await run(() => screen.change.setUntil('2026-12-07'));
  expect([first.aborted, isStopped()]).toEqual([true, false]);
});

it('cannot be saved until the chosen day is counted', async () => {
  jest.mocked(api.post).mockRejectedValue(new Error('No connection'));
  await run(() => screen.change.setUntil('2026-12-06'));
  await act(async () => { await jest.advanceTimersByTimeAsync(60_000); });
  expect(screen.shopping).toMatchObject({ canSave: false, items: undefined, query: { error: expect.any(Error) } });
});

it('saves the answers and what is still chosen, with the changed quantities', async () => {
  await run(() => screen.change.toggle(line(1)));
  await run(() => screen.change.setBuy(line(2), { packs: 5 }));
  expect([line(1), line(2)]).toMatchObject([{ isChosen: false, isNeeded: true }, { isChosen: true, buy: { packs: 5, pack_size: 200, amount: null } }]);
  await run(() => screen.change.setHome(line(3), 100));
  // It does not wait for the server to count it, but the server has to say what is missing.
  jest.mocked(api.post).mockResolvedValue({ ...preview, buy: [...preview.buy, buy(3, 'Ryż')] });
  await run(() => screen.save.mutate());
  expect(jest.mocked(api.put).mock.calls[0]![0]).toMatch(/^\/shopping\/runs\/.+/);
  expect(saved()).toEqual({
    until: null, answers: [answer(3, { answer: 'set', amount: 100 })], items: [{ product_id: 2, packs: 5 }, { product_id: 3 }],
  });
  expect(screen.shopping.hasAnswers).toBe(false);
});

it('leaves out what has been taken down to nothing', async () => {
  await run(() => screen.change.setBuy(line(2), { packs: 0 }));
  expect(line(2)).toMatchObject({ isChosen: false, buy: { packs: 0 } });
  await run(() => screen.change.toggle(line(2)));
  expect(line(2)).toMatchObject({ isChosen: true, buy: { packs: 2 } });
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
  await run(() => screen.change.toggle(line(1)));
  await run(() => screen.change.setHome(line(2), 0));
  expect(line(1).isChosen).toBe(true);
  expect(screen.message).toBe('finish_first');
  expect(screen.shopping).toMatchObject({ isUnfinished: true, hasAnswers: false });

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
  await run(() => screen.change.toggle(line(1)));
  await run(() => screen.save.mutate());
  expect(jest.mocked(api.put).mock.calls[1]![1]).toMatchObject({ items: [{ product_id: 2 }] });
});

it('waits for the same evening, but not for the next shopping', async () => {
  await run(() => screen.change.toggle(line(1)));
  jest.setSystemTime(new Date('2026-12-04T22:00:00.000Z'));
  await open();
  expect(line(1).isChosen).toBe(false);

  jest.setSystemTime(new Date('2026-12-11T17:00:00.000Z'));
  await open();
  expect(line(1).isChosen).toBe(true);
  expect(client.getQueryData(keys.shoppingDraft)).toMatchObject({ answers: [] });
});

it('buys something with a reminder only once it is ticked', async () => {
  jest.mocked(api.post).mockResolvedValue({ ...preview, buy: [...preview.buy, buy(4, 'Papier', { meals: [], needed: 0, packs: 1, needed_amount: null })] });
  client.clear();
  await open();
  expect(line(4)).toMatchObject({ group: 'reminder', isChosen: false });
  await run(() => screen.change.toggle(line(4)));
  expect(line(4).isChosen).toBe(true);
  await run(() => screen.change.toggle(line(4)));
  expect(line(4).isChosen).toBe(false);
  await run(() => screen.save.mutate());
  expect(saved().items.map((item) => (item as { product_id: number }).product_id)).toEqual([1, 2]);
});

it('buys something with a reminder also when a meal starts to need it, and shows that', async () => {
  jest.mocked(api.post).mockResolvedValue({ ...preview, buy: [buy(4, 'Papier', { meals: [], needed: 0, packs: 1, needed_amount: null })] });
  client.clear();
  await open();
  jest.mocked(api.post).mockResolvedValue({ ...preview, buy: [buy(4, 'Papier')] });
  await run(() => screen.shopping.query.refetch());
  expect(line(4)).toMatchObject({ group: 'reminder', isChosen: true });
  await run(() => screen.save.mutate());
  expect(saved().items).toEqual([{ product_id: 4 }]);
});

it('buys something with a reminder once its amount is chosen', async () => {
  jest.mocked(api.post).mockResolvedValue({ ...preview, buy: [buy(4, 'Papier', { meals: [], needed: 0, packs: 1, needed_amount: null })] });
  client.clear();
  await open();
  await run(() => screen.change.setBuy(line(4), { packs: 2 }));
  expect(line(4).isChosen).toBe(true);
  await run(() => screen.save.mutate());
  expect(saved().items).toEqual([{ product_id: 4, packs: 2 }]);
});

const nothing = { check: { review: [], spices: [], have: [] }, buy: [], covered: [] };

it('tells days without meals from a Menu without any', async () => {
  jest.mocked(api.post).mockResolvedValue({ ...nothing, last_planned_date: '2026-12-10' });
  await open();
  expect(screen.shopping.planned).toBe('here');
  await run(() => screen.change.setUntil('2026-12-06'));
  expect(screen.shopping).toMatchObject({ planned: 'later', until: '2026-12-06' });

  jest.mocked(api.post).mockResolvedValue({ ...nothing, last_planned_date: null });
  await run(() => screen.shopping.query.refetch());
  expect(screen.shopping.planned).toBe('none');
});

it('counts a meal that needs nothing to buy', async () => {
  meals = [{ id: 1, date: '2026-12-05' }];
  jest.mocked(api.post).mockResolvedValue({ ...nothing, last_planned_date: '2026-12-10' });
  client.clear();
  await open();
  await run(() => screen.change.setUntil('2026-12-06'));
  expect(screen.shopping.planned).toBe('here');
});

it('knows the last day from the Menu when the shopping cannot be counted', async () => {
  client.clear();
  meals = [{ id: 1, date: '2026-12-08' }];
  jest.mocked(api.post).mockRejectedValue(new TypeError('Network request failed'));
  await open();
  expect(screen.shopping).toMatchObject({ until: '2026-12-08', items: undefined, canSave: false });
});

it('does not bring back the previous day while a failed one is tried again', async () => {
  jest.mocked(api.post).mockRejectedValue(new ApiError(422, {}));
  await run(() => screen.change.setUntil('2026-12-06'));
  await act(async () => { await jest.advanceTimersByTimeAsync(60_000); });
  expect(screen.shopping.items).toBeUndefined();
  jest.mocked(api.post).mockReturnValue(new Promise(() => {}));
  await run(() => screen.shopping.query.refetch());
  expect(screen.shopping.query.fetchStatus).toBe('fetching');
  expect(screen.shopping.items).toBeUndefined();
});
