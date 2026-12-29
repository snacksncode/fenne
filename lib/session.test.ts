import type * as SavedCacheModule from '@/lib/saved-cache';
import type * as SessionModule from '@/lib/session';
import type * as TransportModule from '@/lib/api';

jest.mock('expo-secure-store', () => ({ getItemAsync: jest.fn(), setItemAsync: jest.fn(), deleteItemAsync: jest.fn() }));
jest.mock('expo-notifications', () => ({
  cancelAllScheduledNotificationsAsync: jest.fn(async () => {}),
  dismissAllNotificationsAsync: jest.fn(async () => {}),
}));
jest.mock('@react-native-async-storage/async-storage', () => ({ getItem: jest.fn(), setItem: jest.fn(async () => {}), removeItem: jest.fn(async () => {}), getAllKeys: jest.fn(async () => []), multiRemove: jest.fn(async () => {}) }));
jest.mock('@/query-client', () => ({
  queryClient: new (jest.requireActual('@tanstack/react-query').QueryClient)(),
}));

let session: typeof SessionModule;
let saved: typeof SavedCacheModule;
let transport: typeof TransportModule;
let storage: typeof import('expo-secure-store');
let phone: { cancelAllScheduledNotificationsAsync: jest.Mock; dismissAllNotificationsAsync: jest.Mock };
let secure: Map<string, string>;

beforeEach(() => {
  jest.resetModules();
  storage = jest.requireMock('expo-secure-store');
  secure = new Map([['ee3ad6fddfadb72', 'old-token'], ['ff4f6ac0f731f', 'true'], ['session-cache-scope', 'old-scope']]);
  jest.mocked(storage.getItemAsync).mockImplementation(async (key) => secure.get(key) ?? null);
  jest.mocked(storage.setItemAsync).mockImplementation(async (key, value) => { secure.set(key, value); });
  jest.mocked(storage.deleteItemAsync).mockImplementation(async (key) => { secure.delete(key); });
  phone = jest.requireMock('expo-notifications');
  session = jest.requireActual('@/lib/session');
  saved = jest.requireActual('@/lib/saved-cache');
  transport = jest.requireActual('@/lib/api');
  globalThis.fetch = jest.fn();
});

it('hydrates once and shares credentials with request transport without per-request secure reads', async () => {
  await session.hydrateSession();
  jest.mocked(fetch).mockResolvedValue({ status: 200, ok: true, headers: new Headers(), json: async () => ({ status: 'success', data: [] }) } as Response);
  await transport.api.get('/products');
  await transport.api.get('/pantry_entries');
  expect(storage.getItemAsync).toHaveBeenCalledTimes(3);
  expect(fetch).toHaveBeenLastCalledWith(expect.any(String), expect.objectContaining({ headers: expect.objectContaining({ Authorization: 'Bearer old-token' }) }));
});

it('settles simultaneous unauthorized requests and clears both secure and query state', async () => {
  await session.hydrateSession();
  const { queryClient } = jest.requireMock('@/query-client');
  queryClient.setQueryData(['groceries'], ['old family']);
  jest.mocked(fetch).mockResolvedValue({ status: 401, ok: false, headers: new Headers(), json: async () => ({ status: 'error', errors: { base: ['unauthorized'] } }) } as Response);
  const results = await Promise.allSettled([transport.api.get('/products'), transport.api.get('/pantry_entries')]);
  expect(results.every(({ status }) => status === 'rejected')).toBe(true);
  expect(session.getSession().token).toBeNull();
  expect(secure.has(session.TOKEN_KEY)).toBe(false);
  expect(queryClient.getQueryData(['groceries'])).toBeUndefined();
  expect(jest.requireMock('@react-native-async-storage/async-storage').removeItem.mock.calls.filter(([key]: [string]) => key === 'fenne-v2-queries')).toHaveLength(1);
});

it.each([200, 401])('ignores an old request after signing into a different session (status %s)', async (status) => {
  await session.hydrateSession();
  let finish!: (response: Response) => void;
  jest.mocked(fetch).mockImplementation(() => new Promise((resolve) => { finish = resolve; }));
  const request = transport.api.get('/products');
  await Promise.resolve();
  await session.signOut();
  await session.setSessionToken('new-token');
  finish({ status, ok: status === 200, headers: new Headers(), json: async () => ({ status: 'success', data: ['old family'] }) } as Response);
  await expect(request).rejects.toMatchObject({ name: 'SessionChangedError' });
  expect(session.getSession().token).toBe('new-token');
  expect(secure.get(session.TOKEN_KEY)).toBe('new-token');
});

it('orders logout and an immediately following login without losing the new credentials', async () => {
  await session.hydrateSession();
  const logout = session.signOut();
  const login = session.setSessionToken('new-token');
  await Promise.all([logout, login]);
  expect(session.getSession().token).toBe('new-token');
  expect(secure.get(session.TOKEN_KEY)).toBe('new-token');
  expect(session.getSession().cacheScope).not.toBe('old-scope');
});

describe('cooking timers', () => {
  const household = { id: 2 } as Parameters<typeof session.changeHousehold>[1];

  it.each([
    ['signing out', () => session.signOut()],
    ['the server ending the session', () => session.expireSession('old-token')],
    ['deleting the account', () => session.forgetAccount()],
    ['somebody else signing in', () => session.setSessionToken('new-token')],
    ['moving to another household', () => session.changeHousehold(jest.requireMock('@/query-client').queryClient, household)],
  ])('do not ring after %s', async (_name, end) => {
    await session.hydrateSession();
    expect(phone.cancelAllScheduledNotificationsAsync).not.toHaveBeenCalled();
    await end();
    expect(phone.cancelAllScheduledNotificationsAsync).toHaveBeenCalledTimes(1);
    expect(phone.dismissAllNotificationsAsync).toHaveBeenCalledTimes(1);
  });

  it('do not keep anybody signed in when the phone refuses', async () => {
    jest.spyOn(console, 'error').mockImplementationOnce(() => {});
    await session.hydrateSession();
    phone.cancelAllScheduledNotificationsAsync.mockRejectedValueOnce(new Error('No permission'));
    await session.signOut();
    expect(session.getSession().token).toBeNull();
    expect(secure.has(session.TOKEN_KEY)).toBe(false);
  });
});

it('keeps the person signed in when only the name of the cache cannot be saved', async () => {
  secure.delete('session-cache-scope');
  jest.spyOn(console, 'error').mockImplementationOnce(() => {});
  jest.mocked(storage.setItemAsync).mockRejectedValueOnce(new Error('Locked'));
  await session.hydrateSession();
  expect(session.getSession()).toMatchObject({ token: 'old-token', isLoading: false });
});

it('fails closed when secure storage cannot hydrate', async () => {
  jest.mocked(storage.getItemAsync).mockRejectedValueOnce(new Error('Locked'));
  await session.hydrateSession();
  expect(session.getSession()).toMatchObject({ token: null, isLoading: false });
});

it('does not restore an old cache if logout happens while storage is being read', async () => {
  await session.hydrateSession();
  const cache = jest.requireMock('@react-native-async-storage/async-storage');
  const reads: ((value: string) => void)[] = [];
  cache.getItem.mockImplementation(() => new Promise((resolve) => { reads.push(resolve); }));
  const persister = session.createSessionPersister('old-scope');
  // The first one gets what was read at the start.
  await persister.restoreClient();
  const restoring = persister.restoreClient();
  expect(reads).toHaveLength(2);
  await session.signOut();
  for (const finish of reads) finish(JSON.stringify({ timestamp: Date.now(), buster: 'old-scope', clientState: { queries: [], mutations: [] } }));
  await expect(restoring).resolves.toBeUndefined();
});

it('rejects a failed credential write without publishing an authenticated Session', async () => {
  await session.hydrateSession();
  jest.mocked(storage.setItemAsync).mockRejectedValueOnce(new Error('Secure storage unavailable'));
  await expect(session.setSessionToken('new-token')).rejects.toThrow('Secure storage unavailable');
  expect(session.getSession().token).toBeNull();
  expect(secure.has(session.TOKEN_KEY)).toBe(false);
});

it('does not save a cache through an old persister after logout', async () => {
  await session.hydrateSession();
  const cache = jest.requireMock('@react-native-async-storage/async-storage');
  const persister = session.createSessionPersister('old-scope');
  await session.signOut();
  void persister.persistClient({ timestamp: Date.now(), buster: 'old-scope', clientState: { queries: [], mutations: [] } });
  await saved.flushSavedCache();
  expect(cache.setItem).not.toHaveBeenCalled();
});

it('keeps the V1 token but deletes the V1 cache', async () => {
  secure.delete('session-cache-scope');
  const cache = jest.requireMock('@react-native-async-storage/async-storage');
  await session.hydrateSession();
  expect(session.getSession().token).toBe('old-token');
  expect(cache.removeItem).toHaveBeenCalledWith('TANSTACK_QUERY_CACHE_KEY');
});

it('does not adopt an unauthenticated legacy cache', async () => {
  secure.delete(session.TOKEN_KEY);
  secure.delete('session-cache-scope');
  await session.hydrateSession();
  const persister = session.createSessionPersister(session.getSession().cacheScope);
  await expect(persister.restoreClient()).resolves.toBeUndefined();
});

const useDisk = (...saved: [string, string][]) => {
  const disk = new Map(saved);
  const cache = jest.requireMock('@react-native-async-storage/async-storage');
  cache.getItem.mockImplementation(async (key: string) => disk.get(key) ?? null);
  cache.setItem.mockImplementation(async (key: string, value: string) => { disk.set(key, value); });
  cache.removeItem.mockImplementation(async (key: string) => { disk.delete(key); });
  return disk;
};
const copy = { timestamp: 1, buster: 'old-scope', clientState: { queries: [], mutations: [] } };

it('reads the saved data together with the credentials, and uses it once', async () => {
  useDisk(['fenne-v2-queries', JSON.stringify(copy)]);
  const { getItem } = jest.requireMock('@react-native-async-storage/async-storage');
  const readings = () => getItem.mock.calls.filter(([key]: [string]) => key === 'fenne-v2-queries').length;
  const before = readings();
  const hydrating = session.hydrateSession();
  expect(readings()).toBe(before + 1);
  await hydrating;
  const persister = session.createSessionPersister('old-scope');
  await expect(persister.restoreClient()).resolves.toEqual(copy);
  expect(readings()).toBe(before + 1);
  await persister.restoreClient();
  expect(readings()).toBe(before + 2);
});

it('stays signed in when the saved data cannot be read', async () => {
  useDisk();
  jest.requireMock('@react-native-async-storage/async-storage').getItem.mockImplementation(async (key: string) => {
    if (key !== 'fenne-v2-crashed') throw new Error('Broken');
    return null;
  });
  await session.hydrateSession();
  expect(session.getSession().token).toBe('old-token');
  await expect(session.createSessionPersister('old-scope').restoreClient()).resolves.toBeUndefined();
});

it('never gives the data read at the start to somebody who has just signed in', async () => {
  useDisk(['fenne-v2-queries', JSON.stringify(copy)]);
  await session.hydrateSession();
  await session.setSessionToken('new-token');
  await expect(session.createSessionPersister(session.getSession().cacheScope).restoreClient()).resolves.toBeUndefined();
});

describe('after a crash', () => {
  const broken = copy;
  const waiting: [string, string] = ['fenne-v2-changes-1-1', '[{}]'];

  it('forgets what came from the server, but neither the sign-in nor waiting changes', async () => {
    const disk = useDisk(['fenne-v2-queries', JSON.stringify(broken)], waiting);
    const { queryClient } = jest.requireMock('@/query-client');
    await session.hydrateSession();
    const old = session.createSessionPersister('old-scope');
    queryClient.setQueryData(['groceries'], 'broken');
    const change = queryClient.getMutationCache().build(queryClient, { mutationKey: ['change', 'tick'] });
    const { revision } = session.getSession();

    await session.forgetServerData();
    expect(queryClient.getQueryData(['groceries'])).toBeUndefined();
    expect(queryClient.getMutationCache().getAll()).toEqual([change]);
    expect([...disk]).toEqual([waiting]);
    expect(session.getSession()).toMatchObject({ token: 'old-token', cacheScope: 'old-scope', revision });

    // A save that was delayed until now.
    void old.persistClient(broken);
    await saved.flushSavedCache();
    expect(disk.has('fenne-v2-queries')).toBe(false);
    const next = session.createSessionPersister('old-scope');
    void next.persistClient(broken);
    await saved.flushSavedCache();
    expect(disk.has('fenne-v2-queries')).toBe(true);
  });

  it('starts again without the saved data, once', async () => {
    const disk = useDisk(['fenne-v2-queries', JSON.stringify(broken)], waiting);
    await session.rememberCrash();
    await session.hydrateSession();
    expect([...disk]).toEqual([waiting]);
    expect(session.getSession().token).toBe('old-token');
  });

  it('does not use the saved data also when it cannot be deleted, and tries again next time', async () => {
    const disk = useDisk(['fenne-v2-queries', JSON.stringify(broken)], ['fenne-v2-crashed', 'true']);
    jest.spyOn(console, 'error').mockImplementationOnce(() => {});
    jest.requireMock('@react-native-async-storage/async-storage').removeItem.mockImplementation(async (key: string) => {
      if (key.startsWith('fenne-v2')) throw new Error('Full');
    });
    await session.hydrateSession();
    expect(session.getSession().token).toBe('old-token');
    await expect(session.createSessionPersister('old-scope').restoreClient()).resolves.toBeUndefined();
    expect(disk.has('fenne-v2-crashed')).toBe(true);
  });

  it('keeps the saved data when the app has run well since then', async () => {
    const disk = useDisk(['fenne-v2-queries', JSON.stringify(broken)]);
    await session.rememberCrash();
    await session.forgetCrash();
    await session.hydrateSession();
    expect(disk.has('fenne-v2-queries')).toBe(true);
  });
});
