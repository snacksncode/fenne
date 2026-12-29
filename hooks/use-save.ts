import { useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useReconnect } from '@/hooks/use-reconnect';
import { errorMessage, offlineMessage } from '@/i18n/error-messages';

/** For the main button of a sheet: saves and closes the sheet, or says next to the field why it could not. */
export function useSave(onSaved: () => void) {
  const { t } = useTranslation();
  const [error, setError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  useReconnect(() => {
    if (error === offlineMessage(t)) setError(null);
  });
  // The key on the keyboard and a quick second touch come before the button is turned off.
  const isRunning = useRef(false);
  const run = async (save: () => unknown) => {
    if (isRunning.current) return;
    isRunning.current = true;
    setIsSaving(true);
    setError(null);
    try {
      await save();
      onSaved();
    } catch (failure) {
      setError(errorMessage(failure, t));
      setIsSaving(false);
      isRunning.current = false;
    }
  };
  return { run, error, setError, isSaving };
}
