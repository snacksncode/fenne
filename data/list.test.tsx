/// <reference types="jest" />
import { focusManager, onlineManager, QueryClientProvider } from '@tanstack/react-query';
import { useEffect } from 'react';
import { act, create, type ReactTestRenderer } from 'react-test-renderer';
import { api } from '@/lib/api';
import { useFailedChange } from '@/lib/changes';
import { queryClient } from '@/query-client';
import { useAddToList, useAnswerPackSize, useCheck, useList, useListSeen, useRemoveFromList, useRestoreToList, type ListItemDTO } from './list';

jest.mock('@/lib/api', () => {
  const api = { get: jest.fn(), post: jest.fn(), patch: jest.fn(), put: jest.fn(), delete: jest.fn() };
  return { api, apiFor: () => api };
});

const milk = { id: 1, name: 'Mleko', aisle: 'nabial-i-jajka', unit: 'ml', pack_size: 1000 } as const;
const row: ListItemDTO = {
  id: 'shared', product: milk, label: null, from_menu: false, from_hand: true, unit: 'ml', amount: null, packs: 1, pack_size: 1000,
  needed_amount: null, loose: {}, added_at: '2026-12-04T10:00:00.000Z', checked_at: null, added_by: { id: 2, name: 'Gaba' },
  ask_pack: false, needed: 0, at_home: null, meals: [],
};

let screen: ReturnType<typeof useScreen>;
/** Every list that was on the screen, as "2✓" for two bought packs. */
let seen: string[];
let app: ReactTestRenderer;

function useScreen() {
  useListSeen(true);
  return {
    rows: useList().data ?? [], add: useAddToList(), check: useCheck(), remove: useRemoveFromList(), restore: useRestoreToList(),
    answerPack: useAnswerPackSize(), failed: useFailedChange(),
  };
}
function Screen() {
  const current = useScreen();
  useEffect(() => {
    screen = current;
    const text = current.rows.map(({ packs, checked_at }) => `${packs ?? 1}${checked_at ? '✓' : ''}`).join(' ');
    if (seen.at(-1) !== text) seen.push(text);
  });
  return null;
}
const settle = (ms = 100) => act(async () => { await jest.advanceTimersByTimeAsync(ms); });
const run = async (task: () => unknown) => {
  await act(async () => void task());
  await settle();
};
const calls = (method: 'post' | 'put' | 'patch' | 'delete') => jest.mocked(api[method]).mock.calls.filter(([path]) => path !== '/list_seen');

beforeEach(async () => {
  jest.useFakeTimers({ now: new Date('2026-12-04T17:00:00.000Z') });
  jest.resetAllMocks();
  jest.mocked(api.put).mockResolvedValue(null);
  jest.mocked(api.get).mockResolvedValue([]);
  onlineManager.setOnline(true);
  seen = [];
  act(() => { app = create(<QueryClientProvider client={queryClient}><Screen /></QueryClientProvider>); });
  await settle();
});
afterEach(() => {
  act(() => app.unmount());
  queryClient.clear();
  jest.useRealTimers();
});

it("sends changes made offline to the other person's row of the same product", async () => {
  await run(() => onlineManager.setOnline(false));
  await run(() => screen.add(milk));
  const { id } = screen.rows[0];
  await run(() => screen.check(id));
  expect(seen).toEqual(['', '1', '1✓']);

  // Gaba already had the milk on the list, so the server answers with that row.
  let shared = { ...row, packs: 2 };
  const slowly = <T,>(answer: () => T) => new Promise<T>((done) => setTimeout(() => done(answer()), 50));
  jest.mocked(api.get).mockImplementation(() => slowly(() => [shared]) as never);
  jest.mocked(api.post).mockImplementation(() => slowly(() => shared) as never);
  jest.mocked(api.put).mockImplementation((path) =>
    slowly(() => (path === '/list_seen' ? null : (shared = { ...shared, checked_at: '2026-12-04T17:00:00.000Z' } as never))) as never
  );
  await run(() => onlineManager.setOnline(true));
  await settle(1000);

  expect(calls('post')).toEqual([['/list_items', { id, product_id: 1, at: expect.any(String) }]]);
  expect(calls('put')).toEqual([[`/list_items/${id}/check`, { checked: true, at: expect.any(String) }]]);
  // The tick never disappears on the way.
  expect(seen).toEqual(['', '1', '1✓', '2✓']);
  expect(screen.rows[0].id).toBe('shared');
  expect(screen.failed).toBeNull();
});

it('gives back what was there before adding', async () => {
  jest.mocked(api.get).mockResolvedValue([row]);
  await run(() => queryClient.invalidateQueries());
  await run(() => onlineManager.setOnline(false));
  let added!: ReturnType<typeof screen.add>;
  await run(() => { added = screen.add(milk, { packs: 2 }); });
  expect(screen.rows).toMatchObject([{ id: added.row.id, packs: 3 }]);
  await run(() => added.undo());
  expect(screen.rows).toMatchObject([{ id: 'shared', packs: 1 }]);

  const cheese = { id: null, name: 'Ser babci', aisle: 'inne', unit: 'szt.', pack_size: null } as const;
  await run(() => { added = screen.add(cheese); });
  await run(() => added.undo());
  expect(screen.rows).toHaveLength(1);
});

it("takes back only its own addition when the other person's row turns up", async () => {
  await run(() => onlineManager.setOnline(false));
  let added!: ReturnType<typeof screen.add>;
  await run(() => { added = screen.add(milk); });
  jest.mocked(api.post).mockResolvedValue({ ...row, packs: 2 });
  jest.mocked(api.get).mockResolvedValue([{ ...row, packs: 2 }]);
  await run(() => onlineManager.setOnline(true));
  expect(screen.rows).toMatchObject([{ id: 'shared', packs: 2 }]);

  jest.mocked(api.get).mockResolvedValue([row]);
  await run(() => added.undo());
  expect(calls('delete')).toEqual([[`/list_items/${added.row.id}/addition`]]);
  expect(calls('patch')).toEqual([]);
  // The other person's milk never disappears.
  expect(seen).toEqual(['', '1', '2', '1']);
});

it('shows what was added while the list was still loading for the first time', async () => {
  act(() => app.unmount());
  queryClient.clear();
  // What the server had before the addition, on a slow connection.
  jest.mocked(api.get).mockImplementationOnce(() => new Promise((done) => setTimeout(() => done([] as never), 5000)));
  jest.mocked(api.get).mockResolvedValue([row]);
  jest.mocked(api.post).mockResolvedValue(row);
  act(() => { app = create(<QueryClientProvider client={queryClient}><Screen /></QueryClientProvider>); });
  await run(() => screen.add(milk));
  await settle(6000);
  expect(screen.rows).toMatchObject([{ id: 'shared' }]);
});

it('sends a part with the id of the rest, the pack and what was removed by mistake', async () => {
  jest.mocked(api.get).mockResolvedValue([{ ...row, packs: 3 }]);
  await run(() => queryClient.invalidateQueries());
  await run(() => onlineManager.setOnline(false));
  await run(() => screen.check('shared', { packs: 2 }));
  const rest = screen.rows[1];
  await run(() => screen.answerPack('shared', 500));
  await run(() => screen.remove(rest.id));
  await run(() => screen.restore(rest));
  expect(screen.rows).toMatchObject([{ id: 'shared', packs: 2 }, { id: rest.id, packs: 1, checked_at: null }]);

  jest.mocked(api.put).mockResolvedValue({ ...row, packs: 2 });
  jest.mocked(api.post).mockResolvedValue({ ...row, id: rest.id });
  await run(() => onlineManager.setOnline(true));
  await settle(1000);
  expect(calls('put')).toEqual([
    ['/list_items/shared/check', { checked: true, at: expect.any(String), packs: 2, rest_id: rest.id }],
    ['/list_items/shared/pack', { pack_size: 500 }],
  ]);
  expect(calls('delete')).toEqual([[`/list_items/${rest.id}`]]);
  expect(calls('post')).toEqual([[`/list_items/${rest.id}/restore`]]);
});

it('tells the server about seeing the list only when something changes', async () => {
  const seenCalls = () => jest.mocked(api.put).mock.calls.filter(([path]) => path === '/list_seen').length;
  expect(seenCalls()).toBe(1);
  await run(() => queryClient.invalidateQueries());
  expect(seenCalls()).toBe(1);
  jest.mocked(api.get).mockResolvedValue([row]);
  await run(() => queryClient.invalidateQueries());
  expect(seenCalls()).toBe(2);
  // Fetched while the phone is locked, so nobody has seen it yet.
  await run(() => focusManager.setFocused(false));
  jest.mocked(api.get).mockResolvedValue([row, { ...row, id: 'new' }]);
  await run(() => queryClient.invalidateQueries());
  expect(seenCalls()).toBe(2);
  await run(() => focusManager.setFocused(undefined));
  expect(seenCalls()).toBe(3);
});
