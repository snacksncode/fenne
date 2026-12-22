import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useUpdateProduct, type ProductChanges, type ProductDTO } from '@/data/products';
import { useReconnect } from '@/hooks/use-reconnect';
import { errorMessage, offlineMessage } from '@/i18n/error-messages';
import { showError } from '@/lib/message';
import { useSheetSession } from '@/lib/sheet-context';

/** For changes that need a connection: makes one and, when it fails, says why. */
export function useAttempt() {
  const { t } = useTranslation();
  return async (change: () => Promise<unknown>) => {
    try {
      await change();
    } catch (error) {
      showError(error as Error, t);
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
  const run = async (save: () => unknown) => {
    setIsSaving(true);
    setError(null);
    try {
      await save();
      void session.dismiss();
    } catch (failure) {
      setError(errorMessage(failure as Error, t));
      setIsSaving(false);
    }
  };
  return { run, error, setError, isSaving };
}

/** `shown` already has a change that is being saved. */
export function useSaveProduct(product: ProductDTO) {
  const update = useUpdateProduct();
  const save = (changes: ProductChanges) => update.mutateAsync({ id: product.id, ...changes });
  return { save, shown: update.isPending ? { ...product, ...update.variables } : product };
}
