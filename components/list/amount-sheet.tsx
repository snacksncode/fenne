import { useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { TextInputInstance } from 'react-native';
import { Field } from '@/components/native/field';
import { Row } from '@/components/native/row';
import { Section } from '@/components/native/section';
import { Sheet } from '@/components/native/sheet';
import { SystemIcon } from '@/components/native/system-icon';
import { parseAmount } from '@/components/products/amounts';
import type { ListUnit } from '@/data/list';
import { haptics } from '@/lib/haptics';
import { useSheets, type SheetProps } from '@/lib/sheet-context';

/** A number with a unit, for what the choices do not offer. */
export function AmountSheet({ data: { title, units } }: SheetProps<'list-amount'>) {
  const { t } = useTranslation(['common', 'list']);
  const { dismiss } = useSheets();
  const field = useRef<TextInputInstance>(null);
  const [text, setText] = useState('');
  const [unit, setUnit] = useState(units[0]);
  const [isWrong, setIsWrong] = useState(false);

  const nameOfUnit = (value: ListUnit) => (value === 'szt.' ? t('list:pieces') : value);
  const save = () => {
    const amount = parseAmount(text);
    if (amount) return void dismiss('list-amount', { amount, unit });
    haptics.refuse();
    setIsWrong(true);
    field.current?.focus();
  };

  return (
    <Sheet title={title} save={{ label: t('list:save'), onPress: save }}>
      <Section>
        <Field
          ref={field}
          accessibilityLabel={t('list:amount')}
          suffix={nameOfUnit(unit)}
          placeholder="0"
          keyboardType="decimal-pad"
          autoFocus
          value={text}
          onChangeText={(next) => {
            setText(next);
            setIsWrong(false);
          }}
          error={isWrong ? t('list:amount_missing') : null}
        />
      </Section>
      {units.length > 1 && (
        <Section>
          {units.map((value) => (
            <Row
              key={value}
              name={nameOfUnit(value)}
              trailing={value === unit && <SystemIcon of="check" size={17} color="tint" weight="semibold" />}
              onPress={() => setUnit(value)}
            />
          ))}
        </Section>
      )}
    </Sheet>
  );
}
