import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';
import { unique } from 'remeda';
import { AmountDial } from '@/components/native/amount-dial';
import { Field } from '@/components/native/field';
import { Pills } from '@/components/native/pills';
import { Row } from '@/components/native/row';
import { Section } from '@/components/native/section';
import { Sheet } from '@/components/native/sheet';
import { Text } from '@/components/native/text';
import { useAmounts, useMeasureName } from '@/components/products/amounts';
import { useCatalog, useConversions, useProducts } from '@/data/products';
import { useLargeText } from '@/hooks/use-large-text';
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
  const isLargeText = useLargeText();
  const units = useUnits(ingredient);

  const [quantity, setQuantity] = useState(ingredient.quantity);
  const [unit, setUnit] = useState(ingredient.unit ?? units[0]);
  const [isUnitChosen, setIsUnitChosen] = useState(!!ingredient.unit);
  const [areAllShown, setAreAllShown] = useState(false);
  const [label, setLabel] = useState((ingredient.label ?? ingredient.name).trim());
  const [isWrong, setIsWrong] = useState(false);

  const isToTaste = unit === TO_TASTE;
  const isWeighed = unit === 'g' || unit === 'ml';
  const change = (next: number | null) => {
    setIsWrong(Number.isNaN(next));
    if (Number.isNaN(next)) return;
    setQuantity(next);
    if (isToTaste) setUnit(units.find((other) => other !== TO_TASTE)!);
  };
  const save = () => {
    if (isWrong) return haptics.refuse();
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
    <Sheet title={(ingredient.label ?? ingredient.name).trim()} save={{ label: t('done'), onPress: save }}>
      <AmountDial
        label={t('how_much')}
        value={isToTaste ? null : quantity}
        // "3 łyżki", but never "1,5 kg" for 1500 g.
        unit={isWeighed ? unit : format(quantity ?? 1, unit).replace(/^\S+\s/, '')}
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
                setUnit(value);
                setIsUnitChosen(true);
              },
            })),
            ...(areAllShown ? [] : [{ label: t('other_unit'), onPress: () => setAreAllShown(true) }]),
          ]}
        />
      </View>
      {!isNew && (
        <>
          <Section title={isLargeText ? t('own_name') : undefined}>
            <Field
              isOpen
              // Beside a name this big there is no room left for writing.
              label={isLargeText ? undefined : t('own_name')}
              accessibilityLabel={t('own_name')}
              placeholder={ingredient.name}
              returnKeyType="done"
              value={label}
              onChangeText={setLabel}
            />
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

/** The current one, the product's own units, those from the kitchen, and then all the others. */
function useUnits({ product_id, name, unit }: DraftIngredient) {
  const { i18n } = useTranslation();
  const { data: products = [] } = useProducts();
  const { data: catalog } = useCatalog();
  const product = products.find(({ id }) => id === product_id);
  const entry = catalog?.produkty.find(({ pl, en }) => [pl, en].includes(name));
  const conversions = useConversions({
    conversions: product?.conversions ?? [],
    catalog_id: product?.catalog_id ?? entry?.id ?? null,
  });
  const isSpice = (product?.aisle ?? entry?.dzial) === 'przyprawy';
  const [units] = useState(() =>
    unique([
      ...(unit ? [unit] : []),
      // "Do smaku" and "szczypta" first.
      ...(isSpice ? KITCHEN.toReversed() : []),
      product?.unit ?? entry?.baza ?? 'szt.',
      ...conversions.flatMap(({ miara, baza }) => [miara, baza]).filter((id) => id !== 'cup' || i18n.language === 'en'),
      ...KITCHEN,
      ...(catalog?.miary ?? []).map(({ id }) => id),
    ])
  );
  return units;
}

const styles = StyleSheet.create({
  units: { paddingTop: 16 },
  error: { textAlign: 'center' },
});
