import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { AmountDial } from '@/components/native/amount-dial';
import { Field } from '@/components/native/field';
import { Row } from '@/components/native/row';
import { Section } from '@/components/native/section';
import { Sheet } from '@/components/native/sheet';
import { amountText, parseAmount, useAmounts, useMeasureName } from '@/components/products/amounts';
import { useSaveAndClose, useSaveProduct } from '@/components/products/use-changes';
import { useCatalog, type ConversionDTO } from '@/data/products';
import { useSheets, type SheetProps } from '@/lib/sheet-context';

/** Always the same number of g or ml. */
const FIXED = ['dag', 'kg', 'oz', 'lb', 'l', 'fl oz'];

const isSame = (one: ConversionDTO, other: ConversionDTO) =>
  [one.miara, one.baza].sort().join() === [other.miara, other.baza].sort().join();

export function ConversionSheet({ data: { product, conversion } }: SheetProps<'product-conversion'>) {
  const { t, i18n } = useTranslation(['products', 'home', 'list']);
  const { present } = useSheets();
  const measureName = useMeasureName();
  const { format } = useAmounts();
  const { data: catalog } = useCatalog();
  const { save } = useSaveProduct(product);
  const { run, error, setError, isSaving } = useSaveAndClose();
  const measures = (catalog?.miary ?? [])
    .filter(({ id, nie_liczy_sie }) => !nie_liczy_sie && !FIXED.includes(id) && id !== product.unit)
    .map(({ id }) => id);

  const [measure, setMeasure] = useState(conversion?.miara ?? 'łyżka');
  const [left, setLeft] = useState(amountText(conversion?.ile ?? 1, i18n.language));
  const [na, setNa] = useState<number | null>(conversion?.na ?? null);
  const baza = conversion?.baza ?? product.unit;

  const others = product.conversions.filter((other) => !conversion || !isSame(other, conversion));
  const submit = () => {
    const ile = parseAmount(left);
    if (!ile || !na) return setError(t('home:wrong_amount'));
    const corrected = { ile, miara: measure, na, baza };
    void run(() => save({ conversions: [corrected, ...others.filter((other) => !isSame(other, corrected))] }));
  };
  const chooseMeasure = async () => {
    const options = measures.map((id) => ({ value: id, label: measureName(id) }));
    const chosen = await present('choice', { data: { title: t('measure'), options, value: measure } });
    if (chosen) setMeasure(chosen);
  };
  return (
    <Sheet
      title={conversion ? t('conversion') : t('conversion_new')}
      save={{ label: t('save'), onPress: submit, isSaving }}
    >
      {/* "15", and under it "g = 1 łyżka". */}
      <AmountDial
        autoFocus
        label={measureName(baza)}
        value={na}
        unit={`${baza === 'szt.' ? t('list:pieces') : baza} = ${format(parseAmount(left) ?? 1, measure)}`}
        onChange={setNa}
        onType={(next) => {
          setNa(next);
          setError(null);
        }}
        error={error}
      />
      <Section>
        {!conversion && <Row name={t('measure')} value={measureName(measure)} isLink onPress={measures.length ? () => void chooseMeasure() : undefined} />}
        <Field
          label={t('home:amount')}
          accessibilityLabel={measureName(measure)}
          value={left}
          onChangeText={(next) => {
            setLeft(next);
            setError(null);
          }}
          keyboardType="decimal-pad"
          selectTextOnFocus
        />
      </Section>
      <Section>
        {conversion?.isOwn && (
          <Row
            name={t('conversion_reset')}
            tone="destructive"
            onPress={() => void run(() => save({ conversions: others }))}
          />
        )}
      </Section>
    </Sheet>
  );
}
