import { useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { TextInputInstance } from 'react-native';
import { parseAmount } from '@/components/products/amounts';
import { Button } from '@/components/ui/button';
import { Chips } from '@/components/ui/chips';
import { Sheet } from '@/components/ui/sheet';
import { TextField } from '@/components/ui/text-field';
import type { ListUnit } from '@/data/list';
import { createStyles } from '@/hooks/use-styles';
import { haptics } from '@/lib/haptics';
import { useSheets, type SheetProps } from '@/lib/sheet-context';

/** A number with a unit, for what the buttons do not offer. */
export function AmountSheet({ data: { title, units } }: SheetProps<'list-amount'>) {
  const { t } = useTranslation(['common', 'list']);
  const styles = useStyles();
  const { dismiss } = useSheets();
  const field = useRef<TextInputInstance>(null);
  const [text, setText] = useState('');
  const [unit, setUnit] = useState(units[0]);
  const [isWrong, setIsWrong] = useState(false);

  const nameOf = (value: ListUnit) => (value === 'szt.' ? t('list:pieces') : value);
  const save = () => {
    const amount = parseAmount(text);
    if (amount) return void dismiss('list-amount', { amount, unit });
    haptics.refuse();
    setIsWrong(true);
    field.current?.focus();
  };

  return (
    <Sheet title={title} footer={<Button title={t('list:save')} onPress={save} />}>
      <TextField
        ref={field}
        accessibilityLabel={t('list:amount')}
        suffix={nameOf(unit)}
        keyboardType="decimal-pad"
        autoFocus
        value={text}
        onChangeText={(next) => {
          setText(next);
          setIsWrong(false);
        }}
        error={isWrong ? t('list:amount_missing') : null}
        style={styles.field}
      />
      <Chips isWrapped options={units.map((value) => ({ value, label: nameOf(value) }))} value={unit} onChange={setUnit} />
    </Sheet>
  );
}

const useStyles = createStyles(() => ({ field: { marginBottom: 12 } }));
