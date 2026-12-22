import { useTranslation } from 'react-i18next';
import { daysToWait } from '@/components/list/arrange';
import { rowQuantity } from '@/components/list/quantity';
import { Check } from '@/components/native/check';
import { Row } from '@/components/native/row';
import { useAmounts } from '@/components/products/amounts';
import { asListRow } from '@/components/shopping/as-list-row';
import { useShoppingChanges, type BuyItem } from '@/data/shopping';
import { useToday } from '@/hooks/use-today';
import { useSheets } from '@/lib/sheet-context';

/** Something to buy, as it will be on the List. Unticked, it waits for the next shopping. */
export function BuyRow({ item }: { item: BuyItem }) {
  const { t } = useTranslation(['common', 'shopping', 'list']);
  const { present } = useSheets();
  const amounts = useAmounts();
  const today = useToday();
  const { setChosen, setEnough } = useShoppingChanges();
  const { product: { id }, isChosen, isEnough, isDone } = item;
  const name = item.product.name.trim();
  // The other person has taken care of it in the meantime.
  if (isDone) return <Row name={name} value={t('shopping:done')} leading={<Check isChecked={false} />} isMuted />;

  const row = asListRow(item);
  const days = daysToWait(row, today);
  return (
    <Row
      name={name}
      value={rowQuantity(row, amounts, t('list:pieces'))}
      note={days && isChosen ? t('in_days', { count: days }) : undefined}
      leading={<Check isChecked={isChosen} />}
      isChecked={isChosen}
      isMuted={!isChosen}
      onPress={() => setChosen(id, !isChosen)}
      actions={[
        { label: t('list:change'), symbol: 'edit', isInSwipe: true, onPress: () => void present('shopping-buy', { data: { id, name } }) },
        { label: t('shopping:have_at_home'), symbol: isEnough ? 'check' : 'home', onPress: () => setEnough(id, !isEnough) },
      ]}
    />
  );
}
