import { adapters, createConsumer } from '@rails/actioncable';
import { focusManager, type QueryClient, useQueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';
import { AppState } from 'react-native';
import { invalidate, keys, type Resource } from '@/data/keys';
import { useSession } from '@/hooks/use-session';
import { getBaseUrl, PHONE_ID } from '@/lib/api';
import { flushSavedCache } from '@/lib/saved-cache';

if (typeof globalThis.addEventListener !== 'function') globalThis.addEventListener = () => {};
if (typeof globalThis.removeEventListener !== 'function') globalThis.removeEventListener = () => {};

const FRESH = 5000;

export function useLiveUpdates() {
  const { token } = useSession();
  const client = useQueryClient();

  useEffect(() => {
    if (!token) return;
    let refreshedAt: number | null = Date.now();
    const stopWatching = watchReturns(() => {
      refreshedAt = Date.now();
      void client.invalidateQueries({ queryKey: keys.all });
    });
    const cable = connect(token);
    cable.subscriptions.create(
      { channel: 'InvalidationChannel' },
      {
        received: ({ resources, from }: { resources: Resource[]; from: string | null }) => {
          if (from !== PHONE_ID) void invalidate(client, resources);
        },
        connected: () => {
          const isFresh = refreshedAt !== null && Date.now() - refreshedAt < FRESH;
          refreshedAt = null;
          void fetchMissed(client, isFresh);
        },
      }
    );
    return () => {
      stopWatching();
      cable.disconnect();
    };
  }, [token, client]);
}

const fetchMissed = (client: QueryClient, isFresh: boolean) =>
  client.invalidateQueries({
    queryKey: keys.all,
    predicate: ({ state }) => !isFresh || (state.fetchStatus !== 'fetching' && state.dataUpdatedAt < Date.now() - FRESH),
  });

function connect(token: string) {
  const headers = { Authorization: `Bearer ${token}` };
  class PhoneSocket extends WebSocket {
    constructor(url: string, protocols?: string | string[]) {
      super(url, protocols, ...([{ headers }] as unknown as []));
    }
  }
  adapters.WebSocket = PhoneSocket as typeof adapters.WebSocket;
  return createConsumer(`${getBaseUrl().replace(/^http/, 'ws')}/api/cable`);
}

function watchReturns(onReturn: () => void) {
  focusManager.setFocused(AppState.currentState !== 'background');
  let wasAway = AppState.currentState === 'background';
  const subscription = AppState.addEventListener('change', (state) => {
    if (state === 'background') wasAway = true;
    if (state !== 'active') void flushSavedCache();
    if (state === 'active' && wasAway) {
      wasAway = false;
      onReturn();
    }
    focusManager.setFocused(state !== 'background');
  });
  return () => subscription.remove();
}
