import { usePendingChanges, useUpdateProduct, type ProductChanges, type ProductDTO } from '@/data/products';

/** `shown` already has the changes that are being saved. */
export function useSaveProduct(product: ProductDTO) {
  const update = useUpdateProduct();
  const save = (changes: ProductChanges) => update.mutateAsync({ id: product.id, ...changes });
  const shown = { ...product, ...usePendingChanges(product.id) };
  // Only the server knows the days of an aisle.
  if (shown.keep_days !== product.keep_days && shown.keep_days !== null) shown.shelf_days = shown.keep_days || null;
  return { save, shown };
}
