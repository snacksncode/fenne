import { useEffect, useRef, useState } from 'react';
import { go } from '@/lib/navigation';

export function useSaveAndLeave() {
  const isOpen = useRef(true);
  useEffect(() => {
    isOpen.current = true;
    return () => {
      isOpen.current = false;
    };
  }, []);
  const isSaving = useRef(false);
  const [isBusy, setIsBusy] = useState(false);

  const save = async (change: () => Promise<boolean>, onSaved?: () => void) => {
    if (isSaving.current) return;
    isSaving.current = true;
    setIsBusy(true);
    const isSaved = await change();
    if (isSaved && isOpen.current) {
      onSaved?.();
      return go.back();
    }
    isSaving.current = false;
    setIsBusy(false);
  };
  return { isBusy, save };
}
