import { useTranslation } from 'react-i18next';
import { daysToWait } from '@/components/list/arrange';
import { rowQuantity } from '@/components/list/quantity';
import { useRowActions } from '@/components/list/use-row-actions';
import { Check } from '@/components/native/check';
import { Row } from '@/components/native/row';
import { useAmounts } from '@/components/products/amounts';
import type { ListItemDTO } from '@/data/list';
import { nameOf } from '@/data/list-rows';
import { useToday } from '@/hooks/use-today';

type Props = {
  row: ListItemDTO;
  onToggle: () => void;
  onOpen: () => void;
  /** After buying only some of it. */
  onPart: () => void;
};

/** One thing to buy. Touching it anywhere ticks it. */
export function ItemRow({ row, onToggle, onOpen, onPart }: Props) {
  const { t } = useTranslation(['common', 'list']);
  const amounts = useAmounts();
  const days = daysToWait(row, useToday());
  const { remove, parts } = useRowActions(row);
  const isBought = !!row.checked_at;
  return (
    <Row
      name={nameOf(row)}
      value={rowQuantity(row, amounts, t('list:pieces'))}
      // It stays after ticking, so that the row keeps its height.
      note={days ? t('in_days', { count: days }) : undefined}
      leading={<Check isChecked={isBought} />}
      isChecked={isBought}
      isMuted={isBought}
      onPress={onToggle}
      actions={[
        { label: t('list:change'), symbol: 'edit', isInSwipe: true, onPress: onOpen },
        ...(parts.length
          ? [{
              label: t('list:part'),
              symbol: 'part' as const,
              choices: parts.map(({ label, take }) => ({ label, onPress: () => { take(); onPart(); } })),
            }]
          : []),
        { label: t('list:remove'), symbol: 'trash', isInSwipe: true, isDestructive: true, onPress: remove },
      ]}
    />
  );
}
