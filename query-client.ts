import { QueryClient, onlineManager } from '@tanstack/react-query';
import * as Network from 'expo-network';
import { setUpChanges } from '@/lib/changes';
import { isFinalError } from '@/lib/errors';

const WEEK_IN_MS = 1000 * 60 * 60 * 24 * 7;

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      gcTime: WEEK_IN_MS,
      retry: (count, error) => !isFinalError(error) && count < 3,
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
