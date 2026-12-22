import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import { amountText, parseAmount, useMeasureName } from '@/components/products/amounts';
import { useSaveAndClose, useSaveProduct } from '@/components/products/use-changes';
import { Button } from '@/components/ui/button';
import { Chips } from '@/components/ui/chips';
import { Sheet } from '@/components/ui/sheet';
import { Text } from '@/components/ui/text';
import { TextField } from '@/components/ui/text-field';
import { useCatalog, type ConversionDTO } from '@/data/products';
import { createStyles } from '@/hooks/use-styles';
import type { SheetProps } from '@/lib/sheet-context';

/** Always the same number of g or ml. */
const FIXED = ['dag', 'kg', 'oz', 'lb', 'l', 'fl oz'];

const isSame = (one: ConversionDTO, other: ConversionDTO) =>
  [one.miara, one.baza].sort().join() === [other.miara, other.baza].sort().join();

export function ConversionSheet({ data: { product, conversion } }: SheetProps<'product-conversion'>) {
  const { t, i18n } = useTranslation(['products', 'home']);
  const styles = useStyles();
  const measureName = useMeasureName();
  const { data: catalog } = useCatalog();
  const { save } = useSaveProduct(product);
  const { run, error, setError, isSaving } = useSaveAndClose();
  const measures = (catalog?.miary ?? [])
    .filter(({ id, nie_liczy_sie }) => !nie_liczy_sie && !FIXED.includes(id) && id !== product.unit)
    .map(({ id }) => id);

  const [measure, setMeasure] = useState(conversion?.miara ?? 'łyżka');
  const [left, setLeft] = useState(amountText(conversion?.ile ?? 1, i18n.language));
  const [right, setRight] = useState(amountText(conversion?.na ?? null, i18n.language));
  const baza = conversion?.baza ?? product.unit;

  const others = product.conversions.filter((other) => !conversion || !isSame(other, conversion));
  const submit = () => {
    const [ile, na] = [parseAmount(left), parseAmount(right)];
    if (!ile || !na) return setError(t('home:wrong_amount'));
    const corrected = { ile, miara: measure, na, baza };
    void run(() => save({ conversions: [corrected, ...others.filter((other) => !isSame(other, corrected))] }));
  };
  const field = (value: string, onChangeText: (text: string) => void, unit: string) => (
    <TextField
      accessibilityLabel={measureName(unit)}
      value={value}
      onChangeText={onChangeText}
      keyboardType="decimal-pad"
      suffix={measureName(unit)}
      selectTextOnFocus
      style={styles.field}
    />
  );
  return (
    <Sheet
      title={conversion ? t('conversion') : t('conversion_new')}
      footer={<Button title={t('save')} isLoading={isSaving} onPress={submit} />}
    >
      <View style={styles.form}>
        <View style={styles.equation}>
          {field(left, setLeft, measure)}
          <Text variant="title">=</Text>
          {field(right, setRight, baza)}
        </View>
        {error && <Text color="danger">{error}</Text>}
        {!conversion && (
          <Chips
            isWrapped
            value={measure}
            onChange={setMeasure}
            options={measures.map((id) => ({ value: id, label: measureName(id) }))}
          />
        )}
        {conversion?.isOwn && (
          <Button
            variant="secondary"
            title={t('conversion_reset')}
            onPress={() => void run(() => save({ conversions: others }))}
          />
        )}
      </View>
    </Sheet>
  );
}

const useStyles = createStyles(() => ({
  form: { gap: 16 },
  equation: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 10 },
  field: { flexGrow: 1, flexBasis: 130 },
}));
