import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { pick } from 'remeda';
import { useUpdateProduct, type ProductChanges, type ProductDTO } from '@/data/products';
import { useReconnect } from '@/hooks/use-reconnect';
import { errorMessage, offlineMessage } from '@/i18n/error-messages';
import { showError, showMessage } from '@/lib/message';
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
  const { t } = useTranslation('products');
  const update = useUpdateProduct();
  const { id } = product;
  const save = async (changes: ProductChanges) => {
    const fields = Object.keys(changes) as (keyof ProductChanges)[];
    // The server changes these together with the other ones.
    if (changes.name) fields.push('catalog_id');
    if (changes.unit) fields.push('pack_size');
    if (changes.remind) fields.push('keep_days');
    const previous = pick(product, fields);
    await update.mutateAsync({ id, ...changes });
    showMessage({ text: t('saved'), undo: () => update.mutateAsync({ id, ...previous }) });
  };
  return { save, shown: update.isPending ? { ...product, ...update.variables } : product };
}
