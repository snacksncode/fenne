import { Minus, Plus } from 'lucide-react-native';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import { Calendar } from '@/components/calendar/calendar';
import { useStockWords } from '@/components/home/use-stock-words';
import { amountText, parseAmount, useAmounts } from '@/components/products/amounts';
import { useSaveAndClose } from '@/components/products/use-changes';
import { Button } from '@/components/ui/button';
import { IconButton } from '@/components/ui/icon-button';
import { SettingRow } from '@/components/ui/setting-row';
import { Sheet } from '@/components/ui/sheet';
import { Text } from '@/components/ui/text';
import { TextField } from '@/components/ui/text-field';
import { useConfirmStock, useMoveStock, useSetStock, useUndoMovement } from '@/data/home';
import { createStyles } from '@/hooks/use-styles';
import { useToday } from '@/hooks/use-today';
import { showMessage } from '@/lib/message';
import type { SheetProps } from '@/lib/sheet-context';

const TITLES = { fresh: 'how_much', frozen: 'how_much_frozen', freeze: 'how_much_freeze' } as const;

/** Corrects the fresh or the frozen part, or says how much goes to the freezer. */
export function AmountSheet({ data: { product, item, purpose } }: SheetProps<'stock-amount'>) {
  const { t, i18n } = useTranslation(['home', 'products', 'common']);
  const styles = useStyles();
  const { describe, format } = useAmounts();
  const setStock = useSetStock();
  const confirm = useConfirmStock();
  const move = useMoveStock();
  const undoMovement = useUndoMovement();
  const { run, error, setError, isSaving } = useSaveAndClose();

  const { id, unit, pack_size } = product;
  const counted = (purpose === 'frozen' ? item?.frozen : item?.fresh) ?? null;
  const current = counted !== null && unit !== 'szt.' && counted >= 10 ? Math.round(counted) : counted;
  const [text, setText] = useState(amountText(current || null, i18n.language));
  const [since, setSince] = useState(item?.since ?? undefined);
  const amount = parseAmount(text);

  const step = unit === 'szt.' ? 1 : pack_size ? Math.max(Math.round(pack_size / 10), 1) : 50;
  const change = (by: 1 | -1) => {
    const next = Math.max(Math.round(((amount ?? 0) + by * step) / step) * step, 0);
    setError(null);
    setText(amountText(next, i18n.language));
  };

  const save = async () => {
    if (purpose === 'freeze') {
      const isAll = amount === current;
      const { id: movement } = await move.mutateAsync({
        product_id: id, frozen: true, ...(!isAll && { amount: amount!, unit }),
      });
      return showMessage({ text: t('frozen_done'), undo: () => undoMovement.mutateAsync({ id: movement, undone: true }) });
    }
    const undo =
      amount === null ? confirm(id, since) : setStock(id, { amount, unit, ...(purpose === 'frozen' ? { frozen: true } : { since }) });
    showMessage({ text: t('changed'), undo });
  };
  const submit = () => {
    // An empty field is fine for something whose amount is unknown anyway: only its date changes.
    const isUnknown = !text.trim() && purpose === 'fresh' && !current;
    if (amount === null && !isUnknown) return setError(t('wrong_amount'));
    if (purpose === 'freeze' && !amount) return setError(t('wrong_amount'));
    if (purpose === 'freeze' && amount! > current!) return setError(t('too_much', { amount: format(current, unit) }));
    void run(save);
  };

  return (
    <Sheet
      title={t(TITLES[purpose])}
      footer={<Button title={t('products:save')} isLoading={isSaving} onPress={submit} />}
    >
      <View style={styles.amount}>
        <IconButton variant="quiet" size={54} icon={Minus} label={t('common:less')} isDisabled={!amount} onPress={() => change(-1)} />
        <TextField
          accessibilityLabel={t('amount')}
          value={text}
          onChangeText={(value) => {
            setError(null);
            setText(value);
          }}
          keyboardType="decimal-pad"
          selectTextOnFocus
          suffix={unit === 'szt.' ? t('products:pieces') : unit}
          style={styles.field}
        />
        <IconButton variant="quiet" size={54} icon={Plus} label={t('common:more')} onPress={() => change(1)} />
      </View>
      <Text color={error ? 'danger' : 'textMuted'} accessibilityLiveRegion="polite" style={styles.words}>
        {error ?? (amount === 0 ? t('not_home') : amount !== null ? describe(amount, product) : ' ')}
      </Text>
      {purpose === 'fresh' && <BoughtOn since={since} onChange={setSince} />}
    </Sheet>
  );
}

function BoughtOn({ since, onChange }: { since: string | undefined; onChange: (day: string) => void }) {
  const { t } = useTranslation('home');
  const today = useToday();
  const { relative } = useStockWords();
  const day = since ?? today;
  const [month, setMonth] = useState<string | null>(null);
  return (
    <>
      <SettingRow label={t('bought_on')} explanation={t('bought_on_why')}>
        <Button
          variant="secondary"
          title={relative(day)}
          accessibilityLabel={`${t('bought_on')}: ${relative(day)}`}
          onPress={() => setMonth(month ? null : day)}
        />
      </SettingRow>
      {month && (
        <Calendar
          month={month}
          onMonthChange={setMonth}
          selected={day}
          max={today}
          onSelect={(chosen) => {
            onChange(chosen);
            setMonth(null);
          }}
        />
      )}
    </>
  );
}

const useStyles = createStyles(() => ({
  amount: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  field: { flex: 1 },
  words: { textAlign: 'center', paddingVertical: 14 },
}));
