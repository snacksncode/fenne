import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { capitalize } from 'remeda';
import { useStockWords } from '@/components/home/use-stock-words';
import { AmountRow } from '@/components/native/amount-row';
import { Row } from '@/components/native/row';
import { Section } from '@/components/native/section';
import { Sheet } from '@/components/native/sheet';
import { Text } from '@/components/native/text';
import { useAmounts } from '@/components/products/amounts';
import { useSaveAndClose } from '@/components/products/use-changes';
import { useConfirmStock, useMoveStock, useSetStock } from '@/data/home';
import { daysUntil, formatDay, getDaysAround } from '@/date-tools';
import { createStyles } from '@/hooks/use-styles';
import { useToday } from '@/hooks/use-today';
import { useSheets, type SheetProps } from '@/lib/sheet-context';

const TITLES = { fresh: 'how_much', frozen: 'how_much_frozen', freeze: 'how_much_freeze' } as const;

/** Corrects the fresh or the frozen part, or says how much goes to the freezer. */
export function AmountSheet({ data: { product, item, purpose } }: SheetProps<'stock-amount'>) {
  const { t } = useTranslation(['home', 'products']);
  const styles = useStyles();
  const { format } = useAmounts();
  const setStock = useSetStock();
  const confirm = useConfirmStock();
  const move = useMoveStock();
  const { run, error, setError, isSaving } = useSaveAndClose();

  const { id, unit, pack_size } = product;
  const counted = (purpose === 'frozen' ? item?.frozen : item?.fresh) ?? null;
  const current = counted !== null && unit !== 'szt.' && counted >= 10 ? Math.round(counted) : counted;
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
    void run(save);
  };

  return (
    <Sheet title={t(TITLES[purpose])} save={{ label: t('products:save'), onPress: submit, isSaving }}>
      <Section>
        <AmountRow
          label={t('amount')}
          value={amount}
          unit={unit === 'szt.' ? undefined : unit}
          step={unit === 'szt.' ? 1 : pack_size ? Math.max(Math.round(pack_size / 10), 1) : 50}
          onChange={change}
          onType={change}
        />
        {purpose === 'fresh' && <BoughtOn since={since} onChange={setSince} />}
      </Section>
      {error && (
        <Text variant="footnote" color="destructive" accessibilityLiveRegion="assertive" style={styles.error}>
          {error}
        </Text>
      )}
    </Sheet>
  );
}

function BoughtOn({ since, onChange }: { since: string | undefined; onChange: (day: string) => void }) {
  const { t, i18n } = useTranslation('home');
  const today = useToday();
  const { present } = useSheets();
  const { relative } = useStockWords();
  const day = since ?? today;
  const name = (value: string) => (daysUntil(value, today) >= -1 ? relative(value) : formatDay(value, i18n.language));
  const choose = async () => {
    const days = getDaysAround(today, 1, 0).filter((other) => other <= today).reverse();
    const options = (days.includes(day) ? days : [...days, day]).map((value) => ({ value, label: capitalize(name(value)) }));
    const chosen = await present('choice', { data: { title: t('bought_on'), options, value: day } });
    if (chosen) onChange(chosen);
  };
  return <Row name={t('bought_on')} value={relative(day)} isLink onPress={() => void choose()} />;
}

const useStyles = createStyles(() => ({ error: { paddingTop: 10, paddingHorizontal: 40 } }));
