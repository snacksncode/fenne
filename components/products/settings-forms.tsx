import { ChevronDown, Plus } from 'lucide-react-native';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, TextInput, View } from 'react-native';
import { ErrorLine } from '@/components/native/error-line';
import { Pending } from '@/components/native/states';
import { GlassTouch } from '@/components/native/glass-touch';
import { Text } from '@/components/native/text';
import { mostOf } from '@/components/products/amount-limits';
import { AmountStepper } from '@/components/products/amount-stepper';
import { useAmounts, useMeasureName } from '@/components/products/amounts';
import { sidesOf } from '@/components/products/conversion-sides';
import { PackForm } from '@/components/products/pack-form';
import { usePatientAmount } from '@/components/products/use-patient-amount';
import { BigButton } from '@/components/ui/options';
import { BUTTON_GAP, inField, MARGIN, type } from '@/constants/design';
import { useCatalog, useConversions, useProducts, type BaseUnit, type CatalogDTO, type ConversionDTO, type ProductChanges, type ProductDTO } from '@/data/products';
import { useSave } from '@/hooks/use-save';
import { useColors } from '@/hooks/use-styles';
import { errorMessage } from '@/i18n/error-messages';
import { caret } from '@/lib/caret';
import { haptics } from '@/lib/haptics';
import { nameKey } from '@/utils/name-key';

type FormProps = { product: ProductDTO; save: (changes: ProductChanges) => Promise<unknown>; onDone: () => void };

export function NameForm({ product, save, onDone }: FormProps) {
  const { t } = useTranslation('products');
  const c = useColors();
  const { data: products = [] } = useProducts();
  const { run, error, setError, isSaving } = useSave(onDone);
  const [name, setName] = useState(product.name.trim());
  const next = name.trim().replace(/\s+/g, ' ');
  const submit = () => {
    if (!next) return;
    if (next === product.name) return onDone();
    if (products.some(({ id, names }) => id !== product.id && names.some((other) => nameKey(other) === nameKey(next)))) {
      haptics.refuse();
      return setError(t('name_taken'));
    }
    void run(() => save({ name: next }));
  };
  return (
    <View style={s.form}>
      <TextInput
        accessibilityLabel={t('name')}
        autoFocus
        maxFontSizeMultiplier={2}
        onChangeText={(value) => {
          setName(value);
          setError(null);
        }}
        onSubmitEditing={submit}
        returnKeyType="default"
        {...caret(c.active)}
        submitBehavior="submit"
        style={[inField(type.headline), s.input, { color: c.onSurface, backgroundColor: c.field, borderColor: c.cardOutline }]}
        value={name}
      />
      {!!error && <ErrorLine isLarge style={s.error}>{error}</ErrorLine>}
      <BigButton text={t('save')} isOff={!next} isBusy={isSaving} onPress={submit} />
    </View>
  );
}

export function PackSettings({ product, save, onDone }: FormProps) {
  const { run, error, isSaving } = useSave(onDone);
  const { unit, pack_size } = product;
  return (
    <View style={{ paddingTop: 16 }}>
      <PackForm
        size={pack_size ? { count: pack_size, unit } : undefined}
        unit={unit}
        error={error}
        isSaving={isSaving}
        onSave={(size) => void run(() => save({ pack_size: size.count, ...(size.unit !== unit && { unit: size.unit }) }))}
        onRemove={pack_size ? () => void run(() => save({ pack_size: null })) : undefined}
      />
    </View>
  );
}

/** A number of days that the choices do not offer. */
export function DaysForm({ product, save, onDone }: FormProps) {
  const { t } = useTranslation('products');
  const { run, error, isSaving } = useSave(onDone);
  const [days, setDays] = useState(product.keep_days || product.shelf_days || 7);
  return (
    <View style={s.form}>
      <AmountStepper size="large" label={t('shelf_other')} amount={{ count: days, unit: t('days', { count: days }) }} least={1} most={999} onChange={({ count }) => setDays(Math.max(1, Math.round(count)))} />
      {!!error && <ErrorLine isLarge>{error}</ErrorLine>}
      <BigButton text={t('save')} isBusy={isSaving} onPress={() => void run(() => save({ keep_days: days }))} />
    </View>
  );
}

/** Always the same number of g or ml. */
const FIXED = ['g', 'ml', 'dag', 'kg', 'oz', 'lb', 'l', 'fl oz'];
const COMMON = ['łyżka', 'łyżeczka', 'garść', 'szklanka', 'pęczek'];
const usualGrams: Record<string, number> = { łyżka: 15, łyżeczka: 5, garść: 30, szklanka: 250, pęczek: 50 };

const isSame = (one: ConversionDTO, other: ConversionDTO) => [one.miara, one.baza].sort().join() === [other.miara, other.baza].sort().join();

type ConversionsProps = { product: ProductDTO; save: (changes: ProductChanges) => Promise<unknown> };
/** How much one kitchen measure is. At zero our correction is gone, and what the catalogue says comes back. */
export function Conversions({ product, save }: ConversionsProps) {
  const { t } = useTranslation('products');
  const c = useColors();
  const measureName = useMeasureName();
  const conversions = useConversions(product);
  const catalog = useCatalog();
  const [isAll, setAll] = useState(false);
  const [error, setError] = useState<string>();
  const { unit, conversions: own } = product;

  const set = async (corrected: ConversionDTO) => {
    const others = own.filter((other) => !isSame(other, corrected));
    const next = corrected.ile > 0 && corrected.na > 0 ? [corrected, ...others] : others;
    setError(undefined);
    try {
      await save({ conversions: next });
    } catch (failure) {
      setError(errorMessage(failure, t));
    }
  };

  const free = (catalog.data?.miary ?? [])
    .filter(({ id, nie_liczy_sie }) => !nie_liczy_sie && !FIXED.includes(id) && id !== unit && !conversions.some(({ miara, baza }) => miara === id && baza === unit));
  const offered = isAll ? free : free.filter(({ id }) => COMMON.includes(id));
  // The size of a thing that the catalogue knows comes with the catalogue.
  const isMissing = !catalog.data && product.catalog_id !== null;
  return (
    <View style={s.form}>
      {conversions.map((conversion) => (
        <Conversion key={`${conversion.miara} ${conversion.baza}`} conversion={conversion} onChange={(corrected) => void set(corrected)} />
      ))}
      {!!error && <ErrorLine isLarge>{error}</ErrorLine>}
      {isMissing && <Pending isSmall query={catalog} what={t('conversions_not_loaded')} />}
      <View style={s.pills}>
        {offered.map((measure) => (
          <GlassTouch
            key={measure.id}
            accessibilityLabel={t('add_measure', { measure: measureName(measure.id) })}
            onPress={() => {
              haptics.select();
              void set({ ile: 1, miara: measure.id, na: usualSize(measure, unit), baza: unit });
            }}
            style={s.pill}
          >
            <Plus size={18} color={c.onSurface} strokeWidth={2.4} />
            <Text variant="headline" color="onSurface">{measureName(measure.id)}</Text>
          </GlassTouch>
        ))}
        {offered.length < free.length && (
          <GlassTouch onPress={() => setAll(true)} style={s.pill}>
            <Text variant="headline" color="onSurface">{t('other_measures')}</Text>
            <ChevronDown size={18} color={c.onSurfaceFaint} strokeWidth={2.4} />
          </GlassTouch>
        )}
      </View>
    </View>
  );
}

const usualSize = ({ id, ml }: CatalogDTO['miary'][number], unit: BaseUnit) => (unit === 'szt.' ? 1 : (ml ?? usualGrams[id] ?? 50));

function Conversion({ conversion, onChange }: { conversion: ConversionDTO & { isOwn: boolean }; onChange: (corrected: ConversionDTO) => void }) {
  const { format } = useAmounts();
  const { of, amount: saved, correct } = sidesOf(conversion);
  const { draft, change } = usePatientAmount(saved, ({ count }) => onChange(correct(count)));
  const name = format(of.count, of.unit);
  return (
    <View style={s.conversion}>
      <Text variant="headline" style={s.measure}>{name}</Text>
      <AmountStepper label={name} amount={draft ?? saved} least={conversion.isOwn ? 0 : 0.01} most={mostOf(saved)} onChange={change} />
    </View>
  );
}

const s = StyleSheet.create({
  form: { paddingHorizontal: MARGIN, paddingTop: 16, gap: 16 },
  input: { borderWidth: 1, minHeight: 56, borderRadius: 20, borderCurve: 'continuous', paddingHorizontal: 18, paddingVertical: 14 },
  error: { marginLeft: 18, marginTop: -6 },
  pills: { flexDirection: 'row', flexWrap: 'wrap', gap: BUTTON_GAP },
  pill: { minHeight: 44, minWidth: 60, borderRadius: 22, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, paddingHorizontal: 16, paddingVertical: 8 },
  conversion: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 8 },
  measure: { flexGrow: 1 },
});
