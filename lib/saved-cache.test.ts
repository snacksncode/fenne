import AsyncStorage from '@react-native-async-storage/async-storage';
import { dehydrate, hydrate, QueryClient } from '@tanstack/react-query';
import { createSavedCache, flushSavedCache, savedCacheOptions } from '@/lib/saved-cache';

const mockDisk = new Map<string, string>();
jest.mock('@react-native-async-storage/async-storage', () => ({
  getItem: async (key: string) => mockDisk.get(key) ?? null,
  setItem: async (key: string, value: string) => void mockDisk.set(key, value),
  removeItem: async (key: string) => void mockDisk.delete(key),
}));

const list = ['shared', 'list'];
const { buster, dehydrateOptions } = savedCacheOptions('scope');
const cache = () => createSavedCache(() => true, (task) => task());

/** One run of the app without a connection. */
async function runOffline(seen: unknown) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const saved = await cache().restoreClient();
  if (saved) hydrate(client, saved.clientState);
  expect(client.getQueryState(list)).toMatchObject({ data: seen, status: 'success', error: null });
  await client.fetchQuery({ queryKey: list, queryFn: () => Promise.reject(new Error('Offline')), staleTime: 0 }).catch(() => {});
  expect(client.getQueryState(list)?.status).toBe('error');
  cache().persistClient({ buster, timestamp: 1, clientState: dehydrate(client, dehydrateOptions) });
  await flushSavedCache();
  client.clear();
}

it('keeps what was read before through many starts without a connection', async () => {
  const client = new QueryClient();
  client.setQueryData(list, ['Mleko']);
  cache().persistClient({ buster, timestamp: 1, clientState: dehydrate(client, dehydrateOptions) });
  await flushSavedCache();
  client.clear();
  await runOffline(['Mleko']);
  await runOffline(['Mleko']);
  expect(await AsyncStorage.getItem('fenne-v2-queries')).toContain('Mleko');
});
