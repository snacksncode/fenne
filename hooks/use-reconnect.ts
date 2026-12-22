import { onlineManager, useQueryClient } from '@tanstack/react-query';
import { useEffect, useEffectEvent } from 'react';

/** Runs `callback` when the connection is back: the phone says so or the server has just answered. */
export function useReconnect(callback: () => void) {
  const client = useQueryClient();
  const reconnect = useEffectEvent(callback);
  useEffect(() => {
    const stopPhone = onlineManager.subscribe((isOnline) => {
      if (isOnline) reconnect();
    });
    const stopServer = client.getQueryCache().subscribe((event) => {
      const isAnswer = event.type === 'updated' && event.action.type === 'success' && !event.action.manual;
      if (isAnswer) reconnect();
    });
    return () => {
      stopPhone();
      stopServer();
    };
  }, [client]);
}
