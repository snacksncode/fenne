import { useTranslation } from 'react-i18next';
import { packOf } from '@/components/list/quantity';
import { useCheck, useRemoveFromList, type ListItemDTO } from '@/data/list';

/** What can be done with a thing on the list, both in its menu and in its sheet. */
export function useRowActions(row: ListItemDTO) {
  const { t } = useTranslation('list');
  const check = useCheck();
  const remove = useRemoveFromList();

  const isInPieces = row.amount !== null && row.unit === 'szt.';
  const whole = isInPieces ? row.amount! : (row.packs ?? 1);
  const pack = packOf(row);
  const inOne = row.amount === null && pack?.unit === 'szt.' ? pack.size : 1;
  const parts = row.checked_at ? 0 : Math.min(Math.ceil(whole) - 1, 9);

  return {
    remove: () => remove(row.id),
    /** Two of three cans: those are bought and the rest stays on the list. Empty for a single thing. */
    parts: Array.from({ length: Math.max(parts, 0) }, (_, index) => index + 1).map((count) => ({
      label: `${count * inOne} ${t('pieces')}`,
      take: () => check(row.id, isInPieces ? { amount: count } : { packs: count }),
    })),
  };
}
