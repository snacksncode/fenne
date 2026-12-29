import { useEffect, useEffectEvent } from 'react';
import { go } from '@/lib/navigation';
import { receiveShared, restoreShared, useSharedThing } from '@/lib/shared';
import { closeSheets } from '@/lib/sheets';

/** Opens the import with what another app has shared. For the layout of all screens, which is there only after signing in. */
export function useShared() {
  const shared = useSharedThing();

  const open = useEffectEvent(async () => {
    await closeSheets();
    go.importShared();
  });
  useEffect(() => {
    receiveShared();
    void restoreShared();
  }, []);
  useEffect(() => {
    if (shared) void open();
  }, [shared]);
}
