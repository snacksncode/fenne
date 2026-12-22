import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Field } from '@/components/native/field';
import { Row } from '@/components/native/row';
import { Section } from '@/components/native/section';
import { Sheet } from '@/components/native/sheet';
import { SystemIcon } from '@/components/native/system-icon';
import { amountText, parseAmount } from '@/components/products/amounts';
import { useSaveAndClose, useSaveProduct } from '@/components/products/use-changes';
import type { SheetProps } from '@/lib/sheet-context';

export function NameSheet({ data: { product } }: SheetProps<'product-name'>) {
  const { t } = useTranslation(['products', 'errors']);
  const { save } = useSaveProduct(product);
  const { run, error, setError, isSaving } = useSaveAndClose();
  const [name, setName] = useState(product.name);
  const submit = () => {
    if (name.trim()) void run(() => save({ name: name.trim() }));
    else setError(t('errors:required'));
  };
  return (
    <Sheet title={t('name')} save={{ label: t('save'), onPress: submit, isSaving }}>
      <Section>
        <Field
          accessibilityLabel={t('name')}
          value={name}
          onChangeText={setName}
          onSubmitEditing={submit}
          returnKeyType="done"
          clearButtonMode="while-editing"
          autoFocus
          error={error}
        />
      </Section>
    </Sheet>
  );
}

/** The unit and the size of a pack, because the size means nothing without its unit. */
export function PackSheet({ data: { product } }: SheetProps<'product-pack'>) {
  const { t, i18n } = useTranslation(['products', 'home']);
  const { save } = useSaveProduct(product);
  const { run, error, setError, isSaving } = useSaveAndClose();
  const [unit, setUnit] = useState(product.unit);
  const [text, setText] = useState(amountText(product.pack_size, i18n.language));
  const units = [['g', 'g'], ['ml', 'ml'], ['szt.', 'pieces']] as const;

  const submit = () => {
    const pack_size = parseAmount(text);
    if (text.trim() && !pack_size) return setError(t('home:wrong_amount'));
    void run(() => save({ pack_size, ...(unit !== product.unit && { unit }) }));
  };
  return (
    <Sheet title={t('pack')} save={{ label: t('save'), onPress: submit, isSaving }}>
      <Section>
        <Field
          accessibilityLabel={t('pack')}
          value={text}
          onChangeText={setText}
          keyboardType="decimal-pad"
          placeholder={t('unknown')}
          suffix={unit === 'szt.' ? t('pieces') : unit}
          autoFocus
          selectTextOnFocus
          error={error}
        />
      </Section>
      <Section>
        {units.map(([value, name]) => (
          <Row
            key={value}
            name={t(`units.${name}`)}
            trailing={value === unit && <SystemIcon of="check" size={17} color="tint" weight="semibold" />}
            onPress={() => {
              setUnit(value);
              // 200 g are not 200 pieces.
              setText(value === product.unit ? amountText(product.pack_size, i18n.language) : '');
            }}
          />
        ))}
      </Section>
    </Sheet>
  );
}

/** A number of days that the choices do not offer. */
export function ShelfSheet({ data: { product } }: SheetProps<'product-shelf'>) {
  const { t } = useTranslation(['products', 'home']);
  const { save } = useSaveProduct(product);
  const { run, error, setError, isSaving } = useSaveAndClose();
  const [text, setText] = useState('');

  const submit = () => {
    const days = Number(text);
    if (!Number.isInteger(days) || days <= 0) return setError(t('home:wrong_amount'));
    void run(() => save({ keep_days: days }));
  };
  return (
    <Sheet title={t('shelf_other')} save={{ label: t('save'), onPress: submit, isSaving }}>
      <Section>
        <Field
          accessibilityLabel={t('shelf_other')}
          value={text}
          onChangeText={setText}
          keyboardType="number-pad"
          placeholder="0"
          autoFocus
          error={error}
        />
      </Section>
    </Sheet>
  );
}
