import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { isTooMuch, MOST, stepOf, wholeAmount } from '@/components/home/amounts';
import { BoughtOn } from '@/components/home/bought-on';
import { useStockWords } from '@/components/home/use-stock-words';
import { AmountDial } from '@/components/native/amount-dial';
import { Section } from '@/components/native/section';
import { Sheet } from '@/components/native/sheet';
import { useAmounts } from '@/components/products/amounts';
import { useSaveAndClose } from '@/components/products/use-changes';
import { useConfirmStock, useMoveStock, useSetStock } from '@/data/home';
import type { SheetProps } from '@/lib/sheet-context';

const TITLES = { fresh: 'how_much', frozen: 'how_much_frozen', freeze: 'how_much_freeze' } as const;

/** Corrects the fresh or the frozen part, or says how much goes to the freezer. */
export function AmountSheet({ data: { product, item, purpose } }: SheetProps<'stock-amount'>) {
  const { t } = useTranslation(['home', 'products', 'list']);
  const { format } = useAmounts();
  const { most } = useStockWords();
  const setStock = useSetStock();
  const confirm = useConfirmStock();
  const move = useMoveStock();
  const { run, error, setError, isSaving } = useSaveAndClose();

  const { id, unit } = product;
  const saved = wholeAmount((purpose === 'frozen' ? item?.frozen : item?.fresh) ?? null, unit);
  const current = saved && Math.min(saved, MOST[unit]);
  /** Empty when nobody knows it. */
  const [amount, setAmount] = useState(current || null);
  const [since, setSince] = useState(item?.since ?? undefined);
  const change = (next: number | null) => {
    setError(null);
    setAmount(next);
  };

  const save = async () => {
    if (purpose === 'freeze') {
      return move.mutateAsync({ product_id: id, frozen: true, ...(amount !== current && { amount: amount!, unit }) });
    }
    if (amount === null) return confirm(id, since);
    setStock(id, { amount, unit, ...(purpose === 'frozen' ? { frozen: true } : { since }) });
  };
  const submit = () => {
    // No amount is fine for something whose amount is unknown anyway: only its date changes.
    const isUnknown = amount === null && purpose === 'fresh' && !current;
    if (Number.isNaN(amount) || (amount === null && !isUnknown)) return setError(t('wrong_amount'));
    if (purpose === 'freeze' && !amount) return setError(t('wrong_amount'));
    if (purpose === 'freeze' && amount! > current!) return setError(t('too_much', { amount: format(current, unit) }));
    if (amount !== null && isTooMuch({ amount, unit })) return setError(t('at_most', { amount: most(unit) }));
    void run(save);
  };

  return (
    <Sheet title={t(TITLES[purpose])} save={{ label: t('products:save'), onPress: submit, isSaving }}>
      <AmountDial
        label={t('amount')}
        value={amount}
        unit={unit === 'szt.' ? t('list:pieces') : unit}
        step={stepOf(product)}
        onChange={change}
        onType={change}
        error={error}
      />
      <Section>{purpose === 'fresh' && <BoughtOn since={since} onChange={setSince} />}</Section>
    </Sheet>
  );
}
