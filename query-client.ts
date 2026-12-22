import { createAsyncStoragePersister } from '@tanstack/query-async-storage-persister';
import { QueryClient, onlineManager, defaultShouldDehydrateMutation } from '@tanstack/react-query';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Network from 'expo-network';
import { setUpChanges } from '@/lib/changes';
import { isFinalError } from '@/lib/errors';

export const WEEK_IN_MS = 1000 * 60 * 60 * 24 * 7;

// Persistence is opted into beside each domain's mutation defaults.
export const shouldPersistMutation: typeof defaultShouldDehydrateMutation = (mutation) =>
  defaultShouldDehydrateMutation(mutation) && mutation.meta?.persist === true;

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      gcTime: WEEK_IN_MS,
      retry: (count, error) => !isFinalError(error) && error.name !== 'UnauthorizedError' && count < 3,
    },
    // Without a connection a change fails at once and says so. Only those in lib/changes.ts wait for it.
    mutations: { networkMode: 'always' },
  },
});

setUpChanges(queryClient);

onlineManager.setEventListener((setOnline) => {
  let changed = false;
  let disposed = false;
  const eventSubscription = Network.addNetworkStateListener((state) => {
    changed = true;
    setOnline(!!state.isConnected && state.isInternetReachable !== false);
  });
  void Network.getNetworkStateAsync().then((state) => {
    if (!changed && !disposed) setOnline(!!state.isConnected && state.isInternetReachable !== false);
  }).catch(() => {});
  return () => { disposed = true; eventSubscription.remove(); };
});

/** Where V1 kept its data and queue. They do not fit V2, so the first start deletes them. */
export const V1_CACHE_KEY = 'TANSTACK_QUERY_CACHE_KEY';
export const TANSTACK_QUERY_CACHE_KEY = 'fenne-v2-queries';
export const asyncStoragePersister = createAsyncStoragePersister({
  storage: AsyncStorage,
  key: TANSTACK_QUERY_CACHE_KEY,
});
