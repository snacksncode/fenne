'use no memo'; // Every start here has a React of its own, that the compiler does not know.
/// <reference types="jest" />
import type * as ReactQuery from '@tanstack/react-query';
import type * as Persist from '@tanstack/react-query-persist-client';
import type * as ReactModule from 'react';
import type * as Renderer from 'react-test-renderer';
import type * as Account from '@/data/account';
import type * as Home from '@/data/home';
import type * as List from '@/data/list';
import type * as SavedChanges from '@/hooks/use-saved-changes';
import type * as Changes from '@/lib/changes';
import type * as Errors from '@/lib/errors';
import type * as SavedCache from '@/lib/saved-cache';
import type * as Session from '@/lib/session';
import type * as Client from '@/query-client';

// The disk of the phone outlives every restart of the app.
const mockDisk = new Map<string, string>();
const mockKeychain = new Map<string, string>();
const mockWrites: string[] = [];
/** What happens when the waiting changes are read from the disk. */
const mockReading = { before: async () => {} };
const mockStorage = (values: Map<string, string>) => ({
  get: async (key: string) => values.get(key) ?? null,
  set: async (key: string, value: string) => {
    mockWrites.push(key);
    values.set(key, value);
  },
  remove: async (key: string) => void values.delete(key),
});
jest.mock('@react-native-async-storage/async-storage', () => {
  const { get, set, remove } = mockStorage(mockDisk);
  return {
    getItem: async (key: string) => {
      if (key === 'fenne-v2-changes-1-10') await mockReading.before();
      return get(key);
    },
    setItem: set,
    removeItem: remove,
    getAllKeys: async () => [...mockDisk.keys()],
    multiRemove: async (keys: string[]) => keys.forEach((key) => mockDisk.delete(key)),
  };
});
jest.mock('expo-secure-store', () => {
  const { get, set, remove } = mockStorage(mockKeychain);
  return { getItem: () => null, getItemAsync: get, setItemAsync: set, deleteItemAsync: remove };
});

const mockNetwork = { isConnected: true };
jest.mock('expo-network', () => ({
  addNetworkStateListener: () => ({ remove: () => {} }),
  getNetworkStateAsync: async () => mockNetwork,
}));

type Outcome = 'ok' | 'lost before' | 'lost after' | 'hangs before' | 'hangs after' | number;
type Sent = { user: number; amount: number; request_id: string };

/** A server that, like the real one, ignores a request_id it already knows. */
class Server {
  isReachable = true;
  tokens: Record<string, number> = { 'ola-token': 1 };
  households: Record<number, number> = { 1: 10, 2: 20 };
  stock: Record<number, number> = { 10: 6, 20: 1 };
  /** What happens to the next changes, one by one; after that they succeed. */
  outcomes: Outcome[] = [];
  received: Sent[] = [];
  written: Sent[] = [];
  /** What was fetched, by the end of its address. */
  read: string[] = [];
  /** How long an answer to a GET takes. */
  readTime = 20;
  running = 0;
  mostAtOnce = 0;

  fetch = async (url: string, { method, headers, body }: any): Promise<unknown> => {
    if (!this.isReachable) throw new TypeError('Network request failed');
    const user = this.tokens[headers.Authorization?.replace('Bearer ', '')];
    if (!user) return this.answer(401, { status: 'error', errors: { base: ['unauthorized'] } });
    if (method === 'GET') {
      this.read.push(url.split('/api/')[1]!);
      const data = this.dataAt(url, user);
      await new Promise((done) => setTimeout(done, this.readTime));
      return this.answer(200, { status: 'success', data });
    }

    this.mostAtOnce = Math.max(this.mostAtOnce, ++this.running);
    try {
      return await this.change(user, JSON.parse(body ?? '{}'), headers['X-Household-Id']);
    } finally {
      this.running--;
    }
  };

  private async change(user: number, change: Sent, household?: string) {
    await new Promise((done) => setTimeout(done, 20));
    this.received.push({ ...change, user });
    const outcome = this.outcomes.shift() ?? 'ok';
    if (outcome === 'lost before') throw new TypeError('Network request failed');
    if (outcome === 'hangs before') return new Promise(() => {});
    if (household && household !== String(this.households[user])) {
      return this.answer(409, { status: 'error', errors: { base: ['other_household'] } });
    }
    if (typeof outcome === 'number') return this.answer(outcome, { status: 'error', errors: { amount: ['invalid'] } });

    if (!this.written.some(({ request_id }) => request_id === change.request_id)) {
      this.written.push({ ...change, user });
      this.stock[this.households[user]] = change.amount;
    }
    if (outcome === 'lost after') throw new TypeError('Network request failed');
    if (outcome === 'hangs after') return new Promise(() => {});
    return this.answer(200, { status: 'success', data: {} });
  }

  private dataAt(url: string, user: number) {
    const household = this.households[user];
    if (url.endsWith('/api/me')) return { id: user };
    if (url.endsWith('/api/family')) return { id: household };
    if (url.endsWith('/list_items')) return [{ id: 'row', label: 'mleko 2%', product: { id: 7, name: 'Mleko' }, checked_at: null }];
    const product = { id: 5, name: 'jajka', unit: 'szt.' };
    return [{ product, fresh: this.stock[household], frozen: 0, needed: 0, since: null, expires_on: null }];
  }

  private answer = (status: number, json: object) => ({
    status, ok: status < 300, json: async () => json, headers: { get: () => null },
  });
}

let server: Server;
let app: Awaited<ReturnType<typeof startApp>>;

async function startApp({ online = true } = {}) {
  jest.resetModules();
  const React = jest.requireActual<typeof ReactModule>('react');
  const { act, create } = jest.requireActual<typeof Renderer>('react-test-renderer');
  const { onlineManager } = jest.requireActual<typeof ReactQuery>('@tanstack/react-query');
  const { PersistQueryClientProvider } = jest.requireActual<typeof Persist>('@tanstack/react-query-persist-client');
  const home = jest.requireActual<typeof Home>('@/data/home');
  const list = jest.requireActual<typeof List>('@/data/list');
  const account = jest.requireActual<typeof Account>('@/data/account');
  const { useSavedChanges } = jest.requireActual<typeof SavedChanges>('@/hooks/use-saved-changes');
  const changes = jest.requireActual<typeof Changes>('@/lib/changes');
  const session = jest.requireActual<typeof Session>('@/lib/session');
  const { queryClient } = jest.requireActual<typeof Client>('@/query-client');
  const { flushSavedCache, savedCacheOptions } = jest.requireActual<typeof SavedCache>('@/lib/saved-cache');

  let screen!: ReturnType<typeof useScreen>;
  const seen: unknown[] = [];
  function useScreen() {
    useSavedChanges();
    return {
      amount: home.useHome().data?.[0]?.fresh,
      rows: list.useList().data,
      setStock: home.useSetStock(),
      add: list.useAddToList(),
      remove: list.useRemoveFromList(),
      failed: changes.useFailedChange(),
      waiting: changes.useWaitingChanges().length,
      leave: account.useLeaveFamily(),
    };
  }
  const Screen = () => {
    const current = useScreen();
    React.useEffect(() => {
      screen = current;
      if (seen.at(-1) !== current.amount) seen.push(current.amount);
    });
    return null;
  };
  // The same as in app/_layout.tsx.
  const App = () => {
    const [{ token, cacheScope }, setSession] = React.useState(session.getSession);
    React.useEffect(() => session.sessionStore.sub(session.sessionAtom, () => setSession(session.getSession())), []);
    const persister = React.useMemo(() => session.createSessionPersister(cacheScope), [cacheScope]);
    if (!token) return null;
    return (
      <PersistQueryClientProvider
        key={cacheScope}
        client={queryClient}
        persistOptions={{ persister, ...savedCacheOptions(cacheScope) }}
      >
        <Screen />
      </PersistQueryClientProvider>
    );
  };

  const wait = (ms = 100) => act(async () => { await jest.advanceTimersByTimeAsync(ms); });
  mockNetwork.isConnected = online;
  await session.hydrateSession();
  let renderer!: Renderer.ReactTestRenderer;
  await act(async () => { renderer = create(<App />); });
  await wait();

  return {
    ApiError: jest.requireActual<typeof Errors>('@/lib/errors').ApiError,
    session,
    wait,
    screen: () => screen,
    act: async (change: () => void) => {
      await act(async () => change());
      await wait(10);
    },
    /** Every amount that was on the screen, in order. */
    seen,
    set: async (amount: number) => {
      await act(async () => void screen.setStock(5, { amount, unit: 'szt.' }));
      await wait(10);
    },
    setOnline: async (value: boolean) => {
      await act(async () => onlineManager.setOnline(value));
      await wait();
    },
    startRefetching: () => void queryClient.invalidateQueries(),
    refetch: async () => {
      await act(async () => void queryClient.invalidateQueries());
      await wait();
    },
    signIn: async (token: string) => {
      await act(async () => { await session.setSessionToken(token); });
      await wait();
    },
    /** Closed and opened again for the same owner before the first opening has read the disk. */
    reopen: async () => {
      await act(async () => {
        changes.closeChanges();
        changes.forgetChanges(queryClient);
        for (let i = 0; i < 2; i++) {
          void changes.openChanges(queryClient, '1-10');
          if (!i) changes.closeChanges();
        }
      });
      await wait(10);
    },
    forgetAccount: () => act(async () => { await session.forgetAccount(); }),
    signOut: () => act(async () => { await session.signOut(); }),
    leave: async () => {
      await act(async () => screen.leave.mutate());
      await wait();
    },
    /** The system ends the app, after it went to the background: from now on nothing it does reaches the disk or the server. */
    kill: async () => {
      await act(async () => flushSavedCache());
      const saved = [new Map(mockDisk), new Map(mockKeychain)];
      const { fetch } = globalThis;
      globalThis.fetch = (() => new Promise(() => {})) as never;
      await act(async () => renderer.unmount());
      queryClient.clear();
      await jest.runOnlyPendingTimersAsync();
      globalThis.fetch = fetch;
      [mockDisk, mockKeychain].forEach((disk, index) => {
        disk.clear();
        saved[index].forEach((value, key) => disk.set(key, value));
      });
    },
  };
}

const amounts = (sent: Sent[]) => sent.map(({ amount }) => amount);

beforeEach(async () => {
  jest.useFakeTimers();
  mockReading.before = async () => {};
  mockDisk.clear();
  mockKeychain.clear();
  mockKeychain.set('ee3ad6fddfadb72', 'ola-token');
  server = new Server();
  globalThis.fetch = server.fetch as never;
  app = await startApp();
  expect(app.screen().amount).toBe(6);
});

afterEach(async () => {
  await app.kill();
  jest.useRealTimers();
});

it('shows a change at once and keeps it after the answer', async () => {
  await app.set(3);
  await app.wait();
  expect(app.screen()).toMatchObject({ amount: 3, waiting: 0 });
  expect(app.seen).toEqual([6, 3]);
  expect(amounts(server.written)).toEqual([3]);
});

it('fetches what a change touches once, and only that', async () => {
  server.read = [];
  await app.set(3);
  await app.wait();
  expect(server.read.sort()).toEqual(['home', 'list_items']);
});

it('fetches once after many changes, and the screen never goes back to an earlier one', async () => {
  await app.setOnline(false);
  for (const amount of [5, 4, 3, 2, 1]) await app.set(amount);
  server.read = [];
  app.seen.length = 0;
  await app.setOnline(true);
  await app.wait(1000);
  expect(amounts(server.written)).toEqual([5, 4, 3, 2, 1]);
  expect(server.read.filter((path) => path === 'home').length).toBe(1);
  expect(app.seen).toEqual([1]);
  expect(app.screen()).toMatchObject({ amount: 1, waiting: 0 });
});

it('does not show an answer from before a saved change while the next one is being saved', async () => {
  server.readTime = 30;
  await app.act(() => {
    app.startRefetching();
    app.screen().remove('row');
    app.screen().setStock(5, { amount: 2, unit: 'szt.' });
  });
  await app.wait(25);
  expect(app.screen()).toMatchObject({ rows: [], waiting: 1 });
});

it('shows what the saved changes touched also when the next one cannot be saved for long', async () => {
  await app.setOnline(false);
  await app.set(3);
  await app.set(2);
  server.outcomes = ['ok', ...Array(5).fill(503)];
  server.read = [];
  await app.setOnline(true);
  await app.wait(500);
  expect(app.screen()).toMatchObject({ amount: 2, waiting: 1 });
  expect(server.read).toContain('list_items');
});

it('writes once when the connection breaks before or after the server got the change', async () => {
  server.outcomes = ['lost before', 'lost after', 'lost after'];
  await app.set(3);
  expect(app.screen()).toMatchObject({ amount: 3, waiting: 1 });

  await app.wait(60_000);
  expect(server.received).toHaveLength(4);
  expect(new Set(server.received.map(({ request_id }) => request_id)).size).toBe(1);
  expect(amounts(server.written)).toEqual([3]);
  expect(app.screen()).toMatchObject({ amount: 3, waiting: 0, failed: null });
});

it.each<Outcome>(['hangs before', 'hangs after'])('survives closing the app while a change is sent (%s)', async (outcome) => {
  server.outcomes = [outcome];
  await app.set(3);
  await app.kill();

  app = await startApp();
  expect(server.received).toHaveLength(2);
  expect(amounts(server.written)).toEqual([3]);
  expect(app.screen()).toMatchObject({ amount: 3, waiting: 0 });

  await app.kill();
  app = await startApp();
  expect(server.received).toHaveLength(2);
});

it('gives up a request that never ends and sends it again', async () => {
  server.outcomes = ['hangs after'];
  globalThis.fetch = ((url: string, options: RequestInit) =>
    Promise.race([
      server.fetch(url, options),
      new Promise((_, reject) => options.signal!.addEventListener('abort', () => reject(new Error('Aborted')))),
    ])) as never;
  await app.set(3);
  await app.wait(40_000);
  expect(server.received).toHaveLength(2);
  expect(amounts(server.written)).toEqual([3]);
});

it('tries again after a 5xx with growing breaks', async () => {
  server.outcomes = [500, 503, 502];
  await app.set(3);
  await app.wait(900);
  expect(server.received).toHaveLength(1);
  await app.wait(200);
  expect(server.received).toHaveLength(2);
  await app.wait(1000);
  expect(server.received).toHaveLength(2);
  expect(app.screen()).toMatchObject({ amount: 3, waiting: 1, failed: null });

  await app.wait(60_000);
  expect(amounts(server.written)).toEqual([3]);
});

it('takes back a refused change, says why and goes on with the next one', async () => {
  await app.setOnline(false);
  await app.set(3);
  await app.set(4);
  expect(app.screen()).toMatchObject({ amount: 4, waiting: 2 });

  server.outcomes = ['ok', 422];
  await app.setOnline(true);
  expect(app.screen()).toMatchObject({ amount: 3, waiting: 0 });
  expect(app.screen().failed?.error).toMatchObject({ status: 422, errors: { amount: ['invalid'] } });

  app.screen().failed?.dismiss();
  await app.wait();
  expect(app.screen().failed).toBeNull();
});

it('takes back a refused change also after a restart', async () => {
  await app.wait(2000);
  await app.setOnline(false);
  await app.set(3);
  await app.kill();

  app = await startApp({ online: false });
  expect(app.screen()).toMatchObject({ amount: 3, waiting: 1 });
  server.outcomes = [404];
  await app.setOnline(true);
  expect(app.screen()).toMatchObject({ amount: 6, waiting: 0 });
  expect(app.screen().failed?.error).toMatchObject({ status: 404 });
});

it('names what was not saved, and keeps it through restarts until it is seen', async () => {
  server.outcomes = [422];
  await app.set(3);
  await app.wait();
  expect(app.screen().failed).toMatchObject({ thing: 'jajka', error: { status: 422 } });

  await app.kill();
  app = await startApp();
  expect(app.screen()).toMatchObject({ amount: 6, waiting: 0, failed: { thing: 'jajka' } });
  // The texts are chosen by the class of the error.
  expect(app.screen().failed?.error).toBeInstanceOf(app.ApiError);
  expect(app.screen().failed?.error).toMatchObject({ status: 422, errors: { amount: ['invalid'] } });
  expect(server.received).toHaveLength(1);

  app.screen().failed?.dismiss();
  await app.wait();
  await app.kill();
  app = await startApp();
  expect(app.screen().failed).toBeNull();
});

it('names rows of the list as the person saw them, also those the server does not know yet', async () => {
  await app.setOnline(false);
  await app.act(() => app.screen().remove('row'));
  let added = '';
  await app.act(() => {
    added = app.screen().add({ id: null, name: 'świeczki', aisle: 'inne', unit: 'szt.' } as never).row.id;
  });
  await app.act(() => app.screen().remove(added));
  server.outcomes = [422, 422, 422];
  await app.setOnline(true);

  for (const thing of ['mleko 2%', 'świeczki', 'świeczki']) {
    expect(app.screen().failed).toMatchObject({ thing });
    await app.act(() => app.screen().failed?.dismiss());
  }
  expect(app.screen().failed).toBeNull();
});

it('keeps a refused change while the app stays open, however long', async () => {
  await app.wait(2000);
  await app.setOnline(false);
  await app.set(3);
  await app.kill();
  app = await startApp({ online: false });
  server.outcomes = [422];
  await app.setOnline(true);
  await app.wait(60 * 60_000);
  expect(app.screen().failed).toMatchObject({ thing: 'jajka' });
});

it('shows a refused change only to the person who made it', async () => {
  server.tokens = { ...server.tokens, 'kuba-token': 2, 'ola-again': 1 };
  server.outcomes = [422];
  await app.set(3);
  await app.wait();
  await app.signOut();
  await app.signIn('kuba-token');
  expect(app.screen().failed).toBeNull();
  await app.signOut();
  await app.signIn('ola-again');
  expect(app.screen().failed).toMatchObject({ thing: 'jajka' });
});

it('shows a refused change once after moving to another household', async () => {
  await app.setOnline(false);
  await app.set(3);
  server.households[1] = 20;
  await app.setOnline(true);
  await app.wait(2000);
  await app.kill();
  app = await startApp();
  expect(app.screen().failed).toMatchObject({ thing: 'jajka' });

  app.screen().failed?.dismiss();
  await app.wait();
  expect(app.screen().failed).toBeNull();
  await app.kill();
  server.households[1] = 10;
  app = await startApp();
  await app.wait(2000);
  expect(app.screen().failed).toBeNull();
});

it('sends changes one at a time in their order, also after a restart', async () => {
  await app.wait(2000);
  await app.setOnline(false);
  for (const amount of [1, 2, 3]) await app.set(amount);
  await app.kill();

  app = await startApp({ online: false });
  await app.set(4);
  server.outcomes = ['ok', 500];
  await app.setOnline(true);
  await app.wait(10_000);
  expect(amounts(server.received)).toEqual([1, 2, 2, 3, 4]);
  expect(server.mostAtOnce).toBe(1);
  expect(app.screen()).toMatchObject({ amount: 4, waiting: 0 });
});

it('survives a server that is broken for a few minutes', async () => {
  server.outcomes = Array(12).fill(500);
  await app.set(3);
  await app.wait(300_000);
  expect(amounts(server.written)).toEqual([3]);
  expect(app.screen()).toMatchObject({ amount: 3, waiting: 0, failed: null });
});

it('gives up on a change after fifteen 500s and sends the next one', async () => {
  server.outcomes = [500, 'lost before', 500, 503, ...Array(13).fill(500)];
  await app.set(3);
  await app.set(4);
  await app.wait(600_000);
  expect(amounts(server.written)).toEqual([4]);
  expect(app.screen()).toMatchObject({ amount: 4, waiting: 0, failed: { error: { status: 500 } } });
});

it('waits for a busy server without a limit', async () => {
  server.outcomes = [502, 503, 504, 408, 429, 502, 503, 504, 408, 429];
  await app.set(3);
  await app.wait(300_000);
  expect(amounts(server.written)).toEqual([3]);
  expect(app.screen()).toMatchObject({ amount: 3, waiting: 0, failed: null });
});

it('fresh data does not hide a waiting change', async () => {
  server.outcomes = [500];
  await app.set(3);
  server.stock[10] = 12;
  await app.refetch();
  expect(app.screen()).toMatchObject({ amount: 3, waiting: 1 });
});

it('never sends changes of one person as another and keeps them for their owner', async () => {
  server.tokens = { ...server.tokens, 'kuba-token': 2, 'ola-again': 1 };
  server.outcomes = [500];
  await app.set(3);
  await app.set(4);
  await app.signOut();
  await app.signIn('kuba-token');
  await app.wait(120_000);
  expect(app.screen()).toMatchObject({ amount: 1, waiting: 0 });
  expect(server.received.filter(({ user }) => user === 2)).toEqual([]);

  await app.set(8);
  await app.signOut();
  await app.signIn('ola-again');
  expect(server.written.map(({ user, amount }) => [user, amount])).toEqual([[2, 8], [1, 3], [1, 4]]);
});

it('keeps changes through a 401 and sends them after signing in again', async () => {
  server.tokens = {};
  await app.set(3);
  expect(app.session.getSession()).toMatchObject({ token: null, hasExpired: true });

  server.tokens = { 'ola-again': 1 };
  await app.signIn('ola-again');
  expect(app.session.getSession().hasExpired).toBe(false);
  expect(amounts(server.written)).toEqual([3]);
  expect(app.screen()).toMatchObject({ amount: 3, waiting: 0 });
});

it('does not send changes to a household they were not made for', async () => {
  await app.wait(2000);
  await app.setOnline(false);
  await app.set(3);
  await app.kill();

  server.households[1] = 20;
  mockDisk.delete('fenne-v2-queries');
  app = await startApp();
  await app.wait(60_000);
  expect(server.received).toEqual([]);
  expect(app.screen()).toMatchObject({ amount: 1, waiting: 0 });
});

it('has a change refused when the person was moved to another household on another phone', async () => {
  await app.setOnline(false);
  await app.set(3);
  server.households[1] = 20;
  await app.setOnline(true);
  await app.wait(2000);
  expect(server.written).toEqual([]);
  expect(app.screen()).toMatchObject({ amount: 1, waiting: 0, failed: { error: { errors: { base: ['other_household'] } } } });

  app.screen().failed?.dismiss();
  await app.set(4);
  await app.wait();
  expect(amounts(server.written)).toEqual([4]);
});

it('remembers the household of a change also after a restart', async () => {
  await app.wait(2000);
  await app.setOnline(false);
  await app.set(3);
  await app.kill();
  app = await startApp({ online: false });
  server.households[1] = 20;
  await app.setOnline(true);
  await app.wait(2000);
  expect(server.written).toEqual([]);
});

it('sends a waiting change once when the same person comes back while the disk is still being read', async () => {
  await app.wait(2000);
  await app.setOnline(false);
  await app.set(3);
  await app.kill();
  app = await startApp({ online: false });
  await app.reopen();
  expect(app.screen()).toMatchObject({ amount: 3, waiting: 1 });
  await app.setOnline(true);
  expect(amounts(server.received)).toEqual([3]);
});

it('sends what was tapped during the start after what waited from before', async () => {
  await app.wait(2000);
  await app.setOnline(false);
  await app.set(3);
  await app.kill();

  mockReading.before = () => new Promise((done) => setTimeout(done, 500));
  app = await startApp();
  await app.set(4);
  await app.wait(300);
  expect(app.screen().amount).toBe(4);
  expect(server.received).toEqual([]);
  await app.wait(1000);
  expect(amounts(server.received)).toEqual([3, 4]);
  expect(app.screen()).toMatchObject({ amount: 4, waiting: 0 });
});

it.each([
  ['once', 1, [3, 4]],
  ['every time', Infinity, [4]],
])('does not lose the waiting changes when the disk refuses to be read %s', async (_, times, received) => {
  await app.wait(2000);
  await app.setOnline(false);
  await app.set(3);
  await app.kill();

  let refusals = 0;
  mockReading.before = async () => {
    if (refusals++ < times) throw new Error('Disk busy');
  };
  app = await startApp();
  await app.set(4);
  await app.wait(5000);
  expect(amounts(server.received)).toEqual(received);

  mockReading.before = async () => {};
  await app.kill();
  app = await startApp();
  await app.wait(5000);
  expect(amounts(server.received).slice(0, 3).sort()).toEqual([3, 4]);
});

it('deletes only the changes of the person whose account is gone', async () => {
  server.tokens = { ...server.tokens, 'kuba-token': 2, 'ola-again': 1 };
  await app.setOnline(false);
  await app.set(3);
  await app.signOut();
  await app.signIn('kuba-token');
  await app.setOnline(true);
  await app.setOnline(false);
  await app.set(8);
  await app.forgetAccount();
  expect([...mockDisk.keys()].filter((key) => /changes|refused/.test(key)).sort()).toEqual(['fenne-v2-changes-1-10', 'fenne-v2-refused-1']);
  await app.setOnline(true);
  await app.signIn('ola-again');
  await app.wait(2000);
  expect(amounts(server.written)).toEqual([3]);
});

it('writes to the disk only what is different there', async () => {
  await app.set(3);
  await app.wait();
  await app.kill();
  mockWrites.length = 0;
  app = await startApp();
  await app.set(4);
  await app.wait();
  // The refused changes have not changed.
  expect(new Set(mockWrites.filter((key) => /changes|refused/.test(key)))).toEqual(new Set(['fenne-v2-changes-1-10']));
});

it('does not leave the household while changes wait', async () => {
  server.outcomes = [500];
  await app.set(3);
  await app.leave();
  expect(app.screen().leave.error).toMatchObject({ errors: { base: ['waiting_changes'] } });
});
