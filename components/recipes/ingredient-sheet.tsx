import { useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { TextInputInstance } from 'react-native';
import { unique } from 'remeda';
import { Field } from '@/components/native/field';
import { Row } from '@/components/native/row';
import { Section } from '@/components/native/section';
import { Sheet } from '@/components/native/sheet';
import { SystemIcon } from '@/components/native/system-icon';
import { amountText, parseAmount, useAmounts, useMeasureName } from '@/components/products/amounts';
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
  const { t, i18n } = useTranslation(['recipes', 'home']);
  const { dismiss } = useSheets();
  const { format } = useAmounts();
  const measureName = useMeasureName();
  const units = useUnits(ingredient);
  const field = useRef<TextInputInstance>(null);

  const [text, setText] = useState(amountText(ingredient.quantity, i18n.language));
  const [unit, setUnit] = useState(ingredient.unit ?? units[0]);
  const [isUnitChosen, setIsUnitChosen] = useState(!!ingredient.unit);
  const [areAllShown, setAreAllShown] = useState(false);
  const [label, setLabel] = useState(ingredient.label ?? '');
  const [isWrong, setIsWrong] = useState(false);

  const save = () => {
    const typed = parseAmount(text);
    if (text.trim() && !typed) {
      haptics.refuse();
      setIsWrong(true);
      return field.current?.focus();
    }
    // "Szczypta" alone is one, and nothing at all is fine too.
    const quantity = unit === TO_TASTE ? null : (typed ?? (isUnitChosen && KITCHEN.includes(unit) ? 1 : null));
    void dismiss('recipe-ingredient', {
      ...ingredient,
      quantity,
      unit: quantity !== null || unit === TO_TASTE ? unit : null,
      label: label.trim() && label.trim() !== ingredient.name ? label.trim() : null,
      uncertain: false,
    });
  };

  return (
    <Sheet title={(ingredient.label ?? ingredient.name).trim()} save={{ label: t('done'), onPress: save }}>
      <Section>
        <Field
          ref={field}
          accessibilityLabel={t('how_much')}
          placeholder={unit === TO_TASTE ? undefined : '0'}
          suffix={unit === TO_TASTE ? undefined : measureName(unit)}
          keyboardType="decimal-pad"
          autoFocus
          selectTextOnFocus
          value={unit === TO_TASTE ? format(null, TO_TASTE) : text}
          onChangeText={(value) => {
            setIsWrong(false);
            setText(value);
            if (unit === TO_TASTE) setUnit(units.find((other) => other !== TO_TASTE)!);
          }}
          error={isWrong ? t('home:wrong_amount') : null}
        />
      </Section>
      <Section>
        {(areAllShown ? units : units.slice(0, LIKELY)).map((value) => (
          <Row
            key={value}
            name={value === TO_TASTE ? format(null, value) : measureName(value)}
            trailing={value === unit && <SystemIcon of="check" size={17} color="tint" weight="semibold" />}
            onPress={() => {
              setUnit(value);
              setIsUnitChosen(true);
            }}
          />
        ))}
        {!areAllShown && <Row name={t('other_unit')} tone="tint" onPress={() => setAreAllShown(true)} />}
      </Section>
      {!isNew && (
        <>
          <Section title={t('own_name')}>
            <Field
              accessibilityLabel={t('own_name')}
              placeholder={ingredient.name}
              returnKeyType="done"
              value={label}
              onChangeText={setLabel}
            />
          </Section>
          <Section>
            <Row name={t('product')} value={ingredient.name} isLink onPress={() => void dismiss('recipe-ingredient', 'other-product')} />
          </Section>
          <Section>
            <Row name={t('ingredient_remove')} tone="destructive" onPress={() => void dismiss('recipe-ingredient', 'remove')} />
          </Section>
        </>
      )}
    </Sheet>
  );
}

/** The current one, the product's own units, those from the kitchen, and then all the others. */
function useUnits({ product_id, name, unit }: DraftIngredient) {
  const { data: products = [] } = useProducts();
  const { data: catalog } = useCatalog();
  const product = products.find(({ id }) => id === product_id);
  const entry = catalog?.produkty.find(({ pl, en }) => [pl, en].includes(name));
  const conversions = useConversions({ conversions: product?.conversions ?? [], catalog_id: product?.catalog_id ?? entry?.id ?? null });
  const isSpice = (product?.aisle ?? entry?.dzial) === 'przyprawy';
  const [units] = useState(() =>
    unique([
      ...(unit ? [unit] : []),
      // "Do smaku" and "szczypta" first.
      ...(isSpice ? KITCHEN.toReversed() : []),
      product?.unit ?? entry?.baza ?? 'szt.',
      ...conversions.flatMap(({ miara, baza }) => [miara, baza]),
      ...KITCHEN,
      ...(catalog?.miary ?? []).map(({ id }) => id),
    ])
  );
  return units;
}
