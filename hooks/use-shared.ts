import { useRouter } from 'expo-router';
import { useEffect, useEffectEvent } from 'react';
import { receiveShared, restoreShared, useSharedText } from '@/lib/shared';
import { useSheets } from '@/lib/sheet-context';

/** Opens the import with what another app has shared. For the layout of all screens, which is there only after signing in. */
export function useShared() {
  const router = useRouter();
  const { dismissAll } = useSheets();
  const shared = useSharedText();

  const open = useEffectEvent(async () => {
    await dismissAll();
    router.navigate('/import');
  });
  useEffect(() => {
    receiveShared();
    void restoreShared();
  }, []);
  useEffect(() => {
    if (shared) void open();
  }, [shared]);
}
