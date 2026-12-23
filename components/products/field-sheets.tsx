import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { AmountDial } from '@/components/native/amount-dial';
import { Chips } from '@/components/native/chips';
import { Field } from '@/components/native/field';
import { Section } from '@/components/native/section';
import { Sheet } from '@/components/native/sheet';
import { useSaveAndClose, useSaveProduct } from '@/components/products/use-changes';
import { useAmounts } from '@/components/products/amounts';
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
    <Sheet
      title={t('name')}
      save={{
        label: t('save'),
        onPress: submit,
        isSaving,
        isDisabled: !name.trim() || name.trim() === product.name.trim(),
      }}
    >
      <Section>
        <Field
          accessibilityLabel={t('name')}
          value={name}
          onChangeText={(next) => {
            setName(next);
            setError(null);
          }}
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
  const { t } = useTranslation(['products', 'home']);
  const { save } = useSaveProduct(product);
  const { run, error, setError, isSaving } = useSaveAndClose();
  const [unit, setUnit] = useState(product.unit);
  const [size, setSize] = useState(product.pack_size);
  const { measure } = useAmounts();
  const units = (['g', 'ml', 'szt.'] as const).map((value) => ({
    value,
    label: value === 'szt.' ? t('pieces') : value,
  }));

  const submit = () => {
    if (Number.isNaN(size) || size === 0) return setError(t('home:wrong_amount'));
    void run(() => save({ pack_size: size, ...(unit !== product.unit && { unit }) }));
  };
  return (
    <Sheet
      title={t('pack')}
      save={{
        label: t('save'),
        onPress: submit,
        isSaving,
        isDisabled: size === product.pack_size && unit === product.unit,
      }}
    >
      <AmountDial
        autoFocus
        label={t('pack')}
        value={size}
        unit={measure(size || 0, unit)}
        onChange={setSize}
        onType={(next) => {
          setSize(next);
          setError(null);
        }}
        error={error}
      />
      <Chips
        options={units}
        value={unit}
        onChange={(value) => {
          setUnit(value);
          // 200 g are not 200 pieces.
          setSize(value === product.unit ? product.pack_size : null);
        }}
      />
    </Sheet>
  );
}

/** A number of days that the choices do not offer. */
export function ShelfSheet({ data: { product } }: SheetProps<'product-shelf'>) {
  const { t } = useTranslation(['products', 'home']);
  const { save } = useSaveProduct(product);
  const { run, error, setError, isSaving } = useSaveAndClose();
  const [days, setDays] = useState<number | null>(null);

  const submit = () => {
    if (!days || !Number.isInteger(days)) return setError(t('home:wrong_amount'));
    void run(() => save({ keep_days: days }));
  };
  return (
    <Sheet title={t('shelf_other')} save={{ label: t('save'), onPress: submit, isSaving, isDisabled: !days }}>
      <AmountDial
        autoFocus
        label={t('shelf_other')}
        value={days}
        unit={t('days', { count: days || 0 })}
        onChange={setDays}
        onType={(next) => {
          setDays(next);
          setError(null);
        }}
        error={error}
      />
    </Sheet>
  );
}
