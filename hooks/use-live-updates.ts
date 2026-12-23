import { createConsumer } from '@rails/actioncable';
import { useQueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';
import { useSession } from '@/contexts/session';
import { invalidate, keys, type Resource } from '@/data/keys';
import { getBaseUrl } from '@/lib/api';

// ActionCable expects a browser.
if (typeof globalThis.addEventListener !== 'function') globalThis.addEventListener = () => {};
if (typeof globalThis.removeEventListener !== 'function') globalThis.removeEventListener = () => {};

/** The start of the app has just fetched it, and nothing in these few seconds is worth fetching everything twice. */
const FRESH = 5000;

/** Fetches what somebody else in the household has just changed. */
export function useLiveUpdates() {
  const { token } = useSession();
  const client = useQueryClient();

  useEffect(() => {
    if (!token) return;
    const url = `${getBaseUrl().replace(/^http/, 'ws')}/api/cable?token=${encodeURIComponent(token)}`;
    const cable = createConsumer(url);
    let isFirst = true;
    cable.subscriptions.create(
      { channel: 'InvalidationChannel' },
      {
        received: ({ resources }: { resources: Resource[] }) => void invalidate(client, resources),
        // Whatever happened while there was no connection was not announced.
        connected: () => {
          const isStart = isFirst;
          isFirst = false;
          void client.invalidateQueries({
            queryKey: keys.all,
            predicate: ({ state }) =>
              !isStart || (state.fetchStatus !== 'fetching' && state.dataUpdatedAt < Date.now() - FRESH),
          });
        },
      }
    );
    return () => cable.disconnect();
  }, [token, client]);
}
