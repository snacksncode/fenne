import { createConsumer } from '@rails/actioncable';
import { useQueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';
import { useSession } from '@/contexts/session';
import { invalidate, keys, type Resource } from '@/data/keys';
import { getBaseUrl } from '@/lib/api';

// ActionCable expects a browser.
if (typeof globalThis.addEventListener !== 'function') globalThis.addEventListener = () => {};
if (typeof globalThis.removeEventListener !== 'function') globalThis.removeEventListener = () => {};

/** Fetches what somebody else in the household has just changed. */
export function useLiveUpdates() {
  const { token } = useSession();
  const client = useQueryClient();

  useEffect(() => {
    if (!token) return;
    const url = `${getBaseUrl().replace(/^http/, 'ws')}/api/cable?token=${encodeURIComponent(token)}`;
    const cable = createConsumer(url);
    cable.subscriptions.create(
      { channel: 'InvalidationChannel' },
      {
        received: ({ resources }: { resources: Resource[] }) => void invalidate(client, resources),
        // Whatever happened while there was no connection was not announced.
        connected: () => void client.invalidateQueries({ queryKey: keys.all }),
      }
    );
    return () => cable.disconnect();
  }, [token, client]);
}
