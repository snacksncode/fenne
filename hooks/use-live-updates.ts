import { adapters, createConsumer } from '@rails/actioncable';
import { focusManager, type QueryClient, useQueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';
import { AppState } from 'react-native';
import { invalidate, keys, type Resource } from '@/data/keys';
import { useSession } from '@/hooks/use-session';
import { getBaseUrl, PHONE_ID } from '@/lib/api';
import { flushSavedCache } from '@/lib/saved-cache';

// ActionCable expects a browser.
if (typeof globalThis.addEventListener !== 'function') globalThis.addEventListener = () => {};
if (typeof globalThis.removeEventListener !== 'function') globalThis.removeEventListener = () => {};

/** The start of the app or coming back to it has just fetched it, and nothing in these few seconds is worth fetching everything twice. */
const FRESH = 5000;

/** Keeps the data as fresh as on the server: after coming back to the app and when somebody else in the household changes it. */
export function useLiveUpdates() {
  const { token } = useSession();
  const client = useQueryClient();

  useEffect(() => {
    if (!token) return;
    /** When everything was fetched, until the connection that follows it. */
    let refreshedAt: number | null = Date.now();
    const stopWatching = watchReturns(() => {
      refreshedAt = Date.now();
      void client.invalidateQueries({ queryKey: keys.all });
    });
    const cable = connect(token);
    cable.subscriptions.create(
      { channel: 'InvalidationChannel' },
      {
        // This phone has already fetched what it changed itself.
        received: ({ resources, from }: { resources: Resource[]; from: string | null }) => {
          if (from !== PHONE_ID) void invalidate(client, resources);
        },
        // Whatever happened while there was no connection was not announced.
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

/** The token goes in a header, because addresses end up in the logs on the way. */
function connect(token: string) {
  const headers = { Authorization: `Bearer ${token}` };
  class PhoneSocket extends WebSocket {
    constructor(url: string, protocols?: string | string[]) {
      // React Native takes headers here, which a browser does not have.
      super(url, protocols, ...([{ headers }] as unknown as []));
    }
  }
  adapters.WebSocket = PhoneSocket as typeof adapters.WebSocket;
  return createConsumer(`${getBaseUrl().replace(/^http/, 'ws')}/api/cable`);
}

/** Tells TanStack whether the app is on the screen, and calls `onReturn` first when it comes back from the background. */
function watchReturns(onReturn: () => void) {
  // A mere "inactive" is not leaving: the app also starts with it, and the system's own panels cause it.
  focusManager.setFocused(AppState.currentState !== 'background');
  let wasAway = AppState.currentState === 'background';
  const subscription = AppState.addEventListener('change', (state) => {
    if (state === 'background') wasAway = true;
    // From here the system can end the app without a word.
    if (state !== 'active') void flushSavedCache();
    if (state === 'active' && wasAway) {
      wasAway = false;
      // Before the focus, which would start the same requests, only for these to replace them.
      onReturn();
    }
    focusManager.setFocused(state !== 'background');
  });
  return () => subscription.remove();
}
