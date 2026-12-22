import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { AmountDial } from '@/components/native/amount-dial';
import { Chips } from '@/components/native/chips';
import { Sheet } from '@/components/native/sheet';
import type { ListUnit } from '@/data/list';
import { haptics } from '@/lib/haptics';
import { useSheets, type SheetProps } from '@/lib/sheet-context';

/** A number with a unit, for what the choices do not offer. */
export function AmountSheet({ data: { title, units } }: SheetProps<'list-amount'>) {
  const { t } = useTranslation(['common', 'list']);
  const { dismiss } = useSheets();
  const [amount, setAmount] = useState<number | null>(null);
  const [unit, setUnit] = useState(units[0]);
  const [isWrong, setIsWrong] = useState(false);

  const nameOfUnit = (value: ListUnit) => (value === 'szt.' ? t('list:pieces') : value);
  const change = (next: number | null) => {
    setAmount(next);
    setIsWrong(false);
  };
  const save = () => {
    if (amount) return void dismiss('list-amount', { amount, unit });
    haptics.refuse();
    setIsWrong(true);
  };

  return (
    <Sheet title={title} save={{ label: t('list:save'), onPress: save }}>
      <AmountDial
        autoFocus
        label={t('list:amount')}
        value={amount}
        unit={nameOfUnit(unit)}
        onChange={change}
        onType={change}
        error={isWrong ? t('list:amount_missing') : null}
      />
      {units.length > 1 && (
        <Chips value={unit} onChange={setUnit} options={units.map((value) => ({ value, label: nameOfUnit(value) }))} />
      )}
    </Sheet>
  );
}
