import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';
import { unique } from 'remeda';
import { AmountDial } from '@/components/native/amount-dial';
import { Pills } from '@/components/native/pills';
import { Row } from '@/components/native/row';
import { Section } from '@/components/native/section';
import { Sheet } from '@/components/native/sheet';
import { Text } from '@/components/native/text';
import { useAmounts, useMeasureName } from '@/components/products/amounts';
import { useCatalog, useConversions, useProducts } from '@/data/products';
import { haptics } from '@/lib/haptics';
import type { DraftIngredient } from '@/lib/recipe-draft';
import { useSheets, type SheetProps } from '@/lib/sheet-context';

const TO_TASTE = 'do smaku';
const KITCHEN = ['łyżka', 'łyżeczka', 'szklanka', 'garść', 'szczypta', TO_TASTE];
/** The rest of the units is one touch further. */
const LIKELY = 6;

/** How much of an ingredient. For one that is already in the recipe, also everything else about it. */
export function IngredientSheet({ data: { ingredient, isNew } }: SheetProps<'recipe-ingredient'>) {
  const { t } = useTranslation(['recipes', 'home']);
  const { dismiss } = useSheets();
  const { format } = useAmounts();
  const measureName = useMeasureName();
  const { units, isKnown } = useUnits(ingredient);

  const [quantity, setQuantity] = useState(ingredient.quantity);
  const [picked, setPicked] = useState(ingredient.unit);
  /** Empty only for an ingredient without a unit, until its product is known. */
  const unit = picked ?? units[0] ?? null;
  const [isUnitChosen, setIsUnitChosen] = useState(!!ingredient.unit);
  const [areAllShown, setAreAllShown] = useState(false);
  const name = (ingredient.label ?? ingredient.name).trim();
  const [label, setLabel] = useState(name);
  const [isWrong, setIsWrong] = useState(false);

  const isToTaste = unit === TO_TASTE;
  const isWeighed = unit === 'g' || unit === 'ml';
  const change = (next: number | null) => {
    setIsWrong(Number.isNaN(next));
    if (Number.isNaN(next)) return;
    const measured = isToTaste ? units.find((other) => other !== TO_TASTE) : unit;
    if (!measured) return;
    setQuantity(next);
    if (isToTaste) setPicked(measured);
  };
  // A new one can be added as it is, and one read uncertainly has to be confirmed.
  const isChanged =
    isNew ||
    ingredient.uncertain ||
    isWrong ||
    quantity !== ingredient.quantity ||
    picked !== ingredient.unit ||
    isUnitChosen !== !!ingredient.unit ||
    label.trim() !== name;
  const save = () => {
    if (isWrong || !unit) return haptics.refuse();
    // "Szczypta" alone is one, and nothing at all is fine too.
    const amount = isToTaste ? null : (quantity ?? (isUnitChosen && KITCHEN.includes(unit) ? 1 : null));
    void dismiss('recipe-ingredient', {
      ...ingredient,
      quantity: amount,
      unit: amount !== null || isToTaste ? unit : null,
      label: label.trim() && label.trim() !== ingredient.name ? label.trim() : null,
      uncertain: false,
    });
  };

  return (
    <Sheet
      title={isNew ? name : label}
      rename={isNew ? undefined : { label: t('own_name'), placeholder: ingredient.name, onChange: setLabel }}
      save={{ label: t('done'), isDisabled: !unit || !isChanged, onPress: save }}
    >
      <AmountDial
        label={t('how_much')}
        value={isToTaste ? null : quantity}
        // "3 łyżki", but never "1,5 kg" for 1500 g.
        unit={!unit || isWeighed ? (unit ?? '') : format(quantity ?? 1, unit).replace(/^\S+\s/, '')}
        step={isWeighed ? 50 : 1}
        onChange={change}
        onType={change}
      />
      {isWrong && (
        <Text variant="footnote" color="destructive" accessibilityLiveRegion="assertive" style={styles.error}>
          {t('home:wrong_amount')}
        </Text>
      )}
      <View style={styles.units}>
        <Pills
          pills={[
            ...(areAllShown ? units : units.slice(0, LIKELY)).map((value) => ({
              label: value === TO_TASTE ? format(null, value) : measureName(value),
              isChosen: value === unit,
              onPress: () => {
                setPicked(value);
                setIsUnitChosen(true);
              },
            })),
            ...(areAllShown || !isKnown ? [] : [{ label: t('other_unit'), onPress: () => setAreAllShown(true) }]),
          ]}
        />
      </View>
      {!isNew && (
        <>
          <Section>
            <Row
              name={t('product')}
              value={ingredient.name}
              isLink
              onPress={() => void dismiss('recipe-ingredient', 'other-product')}
            />
          </Section>
          <Section>
            <Row
              name={t('ingredient_remove')}
              tone="destructive"
              onPress={() => void dismiss('recipe-ingredient', 'remove')}
            />
          </Section>
        </>
      )}
    </Sheet>
  );
}

/**
 * The current one, the product's own units, those from the kitchen, and then all the others. Until the product and the
 * catalogue are known, only the current one, which stays first. After that nothing here changes under a finger.
 */
function useUnits({ product_id, name, unit }: DraftIngredient) {
  const { i18n } = useTranslation();
  const products = useProducts();
  const catalog = useCatalog();
  const product = products.data?.find(({ id }) => id === product_id);
  const entry = catalog.data?.produkty.find(({ pl, en }) => [pl, en].includes(name));
  const conversions = useConversions({
    conversions: product?.conversions ?? [],
    catalog_id: product?.catalog_id ?? entry?.id ?? null,
  });
  const isSpice = (product?.aisle ?? entry?.dzial) === 'przyprawy';
  const [units, setUnits] = useState<string[]>();
  // Without a connection there is nothing to wait for.
  const isKnown = [products, catalog].every(({ isPending, isPaused }) => !isPending || isPaused);
  if (!units && isKnown) {
    const known = unique([
      ...(unit ? [unit] : []),
      // "Do smaku" and "szczypta" first.
      ...(isSpice ? KITCHEN.toReversed() : []),
      product?.unit ?? entry?.baza ?? 'szt.',
      ...conversions.flatMap(({ miara, baza }) => [miara, baza]).filter((id) => id !== 'cup' || i18n.language === 'en'),
      ...KITCHEN,
      ...(catalog.data?.miary ?? []).map(({ id }) => id),
    ]);
    setUnits(known);
    return { units: known, isKnown };
  }
  return { units: units ?? (unit ? [unit] : []), isKnown: !!units };
}

const styles = StyleSheet.create({
  // The place of the units waits for them.
  units: { minHeight: 60, paddingTop: 16 },
  error: { textAlign: 'center' },
});
