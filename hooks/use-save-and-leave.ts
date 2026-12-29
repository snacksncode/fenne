import { useEffect, useRef, useState } from 'react';
import { go } from '@/lib/navigation';

/** Closes the screen only after its change was saved, so that without an answer from the server everything stays for another try. */
export function useSaveAndLeave() {
  // Closed by hand while saving, it must not close another screen afterwards.
  const isOpen = useRef(true);
  useEffect(() => {
    isOpen.current = true;
    return () => {
      isOpen.current = false;
    };
  }, []);
  /** Known at once, unlike the state, when something is touched twice. */
  const isSaving = useRef(false);
  const [isBusy, setIsBusy] = useState(false);

  const save = async (change: () => Promise<boolean>, onSaved?: () => void) => {
    if (isSaving.current) return;
    isSaving.current = true;
    setIsBusy(true);
    const isSaved = await change();
    if (isSaved && isOpen.current) {
      onSaved?.();
      // It can still be touched while it goes away, so it stays locked.
      return go.back();
    }
    isSaving.current = false;
    setIsBusy(false);
  };
  return { isBusy, save };
}
