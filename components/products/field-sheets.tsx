import { Check } from 'lucide-react-native';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import { amountText, parseAmount, useAmounts } from '@/components/products/amounts';
import { useSaveAndClose, useSaveProduct } from '@/components/products/use-changes';
import { aisleIcon } from '@/components/ui/aisle';
import { Button } from '@/components/ui/button';
import { Chips } from '@/components/ui/chips';
import { Icon } from '@/components/ui/icon';
import { ListRow } from '@/components/ui/list-row';
import { Segmented } from '@/components/ui/segmented';
import { Sheet } from '@/components/ui/sheet';
import { Text } from '@/components/ui/text';
import { TextField } from '@/components/ui/text-field';
import { useAisles } from '@/hooks/use-aisles';
import { createStyles } from '@/hooks/use-styles';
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
    <Sheet title={t('name')} footer={<Button title={t('save')} isLoading={isSaving} onPress={submit} />}>
      <TextField
        accessibilityLabel={t('name')}
        value={name}
        onChangeText={setName}
        onSubmitEditing={submit}
        returnKeyType="done"
        autoFocus
        error={error}
      />
    </Sheet>
  );
}

export function AisleSheet({ data: { product } }: SheetProps<'product-aisle'>) {
  const { t } = useTranslation('products');
  const { save } = useSaveProduct(product);
  const { run, error } = useSaveAndClose();
  return (
    <Sheet title={t('aisle')} isTall>
      {error && <Text color="danger">{error}</Text>}
      {useAisles().map(({ id, name }) => (
        <ListRow
          key={id}
          isInSheet
          name={name}
          leading={<Icon of={aisleIcon(id)} color="textMuted" />}
          trailing={id === product.aisle && <Icon of={Check} strokeWidth={3} />}
          onPress={() => void run(() => save({ aisle: id }))}
        />
      ))}
    </Sheet>
  );
}

/** The unit and the size of a pack, because the size means nothing without its unit. */
export function PackSheet({ data: { product } }: SheetProps<'product-pack'>) {
  const { t, i18n } = useTranslation(['products', 'home']);
  const styles = useStyles();
  const { save } = useSaveProduct(product);
  const { run, error, setError, isSaving } = useSaveAndClose();
  const [unit, setUnit] = useState(product.unit);
  const [text, setText] = useState(amountText(product.pack_size, i18n.language));

  const submit = () => {
    const pack_size = parseAmount(text);
    if (text.trim() && !pack_size) return setError(t('home:wrong_amount'));
    void run(() => save({ pack_size, ...(unit !== product.unit && { unit }) }));
  };
  return (
    <Sheet title={t('pack')} footer={<Button title={t('save')} isLoading={isSaving} onPress={submit} />}>
      <View style={styles.form}>
        <Text color="textMuted">{t('pack_why')}</Text>
        <TextField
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
        <View>
          <Text variant="label" color="textMuted" style={styles.label}>
            {t('counted_in')}
          </Text>
          <Segmented
            value={unit}
            onChange={(next) => {
              setUnit(next);
              // 200 g are not 200 pieces.
              setText(next === product.unit ? amountText(product.pack_size, i18n.language) : '');
            }}
            options={[
              { value: 'g', label: t('units.g') },
              { value: 'ml', label: t('units.ml') },
              { value: 'szt.', label: t('units.pieces') },
            ]}
          />
        </View>
        {unit !== product.unit && <Text color="textMuted">{t('counted_in_why')}</Text>}
      </View>
    </Sheet>
  );
}

const SHELF_DAYS = [7, 14, 30, 60, 0];

export function ShelfSheet({ data: { product } }: SheetProps<'product-shelf'>) {
  const { t } = useTranslation(['products', 'home']);
  const styles = useStyles();
  const { shelfTime } = useAmounts();
  const { save } = useSaveProduct(product);
  const { run, error, setError, isSaving } = useSaveAndClose();
  const { keep_days } = product;
  const isTyped = keep_days !== null && !SHELF_DAYS.includes(keep_days);
  const [text, setText] = useState(isTyped ? String(keep_days) : '');

  const submit = () => {
    const days = Number(text);
    if (!Number.isInteger(days) || days <= 0) return setError(t('home:wrong_amount'));
    void run(() => save({ keep_days: days }));
  };
  return (
    <Sheet title={t('shelf')}>
      <View style={styles.form}>
        <Text color="textMuted">{t('shelf_why')}</Text>
        <Chips
          isWrapped
          value={isTyped ? 'typed' : String(keep_days)}
          onChange={(value) => void run(() => save({ keep_days: value === 'null' ? null : Number(value) }))}
          options={[
            { value: 'null', label: t('shelf_as_aisle') },
            ...SHELF_DAYS.map((days) => ({ value: String(days), label: shelfTime(days) })),
          ]}
        />
        <TextField
          label={t('shelf_other')}
          value={text}
          onChangeText={setText}
          keyboardType="number-pad"
          error={error}
        />
        {!!text && <Button title={t('save')} isLoading={isSaving} onPress={submit} />}
      </View>
    </Sheet>
  );
}

const useStyles = createStyles(() => ({
  form: { gap: 16 },
  label: { paddingBottom: 6, paddingHorizontal: 4 },
}));
