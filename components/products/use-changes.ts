import { useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { usePendingChanges, useUpdateProduct, type ProductChanges, type ProductDTO } from '@/data/products';
import { useReconnect } from '@/hooks/use-reconnect';
import { errorMessage, offlineMessage } from '@/i18n/error-messages';
import { ApiError } from '@/lib/errors';
import { showError, showMessage } from '@/lib/message';
import { useSheetSession } from '@/lib/sheet-context';

/** For changes that need a connection: makes one and, when it fails, says why. `what` says first what has failed. */
export function useAttempt() {
  const { t } = useTranslation();
  return async (change: () => Promise<unknown>, what?: string) => {
    try {
      await change();
    } catch (error) {
      if (!what) return showError(error as Error, t);
      showMessage({ text: `${what} ${errorMessage(error as Error, t)}`, isOffline: !(error instanceof ApiError) });
    }
  };
}

/** For the main button of a sheet: saves and closes the sheet, or says next to the field why it could not. */
export function useSaveAndClose() {
  const { t } = useTranslation();
  const session = useSheetSession();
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
      void session.dismiss();
    } catch (failure) {
      setError(errorMessage(failure as Error, t));
      setIsSaving(false);
      isRunning.current = false;
    }
  };
  return { run, error, setError, isSaving };
}

/** `shown` already has the changes that are being saved. */
export function useSaveProduct(product: ProductDTO) {
  const update = useUpdateProduct();
  const save = (changes: ProductChanges) => update.mutateAsync({ id: product.id, ...changes });
  const shown = { ...product, ...usePendingChanges(product.id) };
  // Only the server knows the days of an aisle.
  if (shown.keep_days !== product.keep_days && shown.keep_days !== null) shown.shelf_days = shown.keep_days || null;
  return { save, shown };
}
