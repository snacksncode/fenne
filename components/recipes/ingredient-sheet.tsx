import { ChevronLeft, Package, Trash2 } from 'lucide-react-native';
import { useDeferredValue, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, TextInput, useWindowDimensions, View } from 'react-native';
import { MOST } from '@/components/native/text';
import { useAmounts, useMeasureName } from '@/components/products/amounts';
import { TO_TASTE } from '@/components/recipes/ingredient-amount';
import { useAisleOf, useIngredientUnits } from '@/components/recipes/use-ingredient-units';
import { chosen, useIngredientWords } from '@/components/recipes/written-ingredient';
import { FoundProduct } from '@/components/recipes/found-product';
import { AisleIcon } from '@/components/ui/aisle-icon';
import { CloseButton, TopButton } from '@/components/ui/bars';
import { OptionRows } from '@/components/ui/options';
import { Chips } from '@/components/ui/rows';
import { AmountStepper } from '@/components/products/amount-stepper';
import { inField, MARGIN, type } from '@/constants/design';
import { type ProductOption, useProductSearch } from '@/data/products';
import { useBackButton } from '@/hooks/use-back-button';
import { useFocus } from '@/hooks/use-focus';
import { useColors } from '@/hooks/use-styles';
import { caret } from '@/lib/caret';
import type { DraftIngredient } from '@/lib/recipe-draft';

const START: Record<string, number> = { g: 100, ml: 100 };
/** The rest of the units is one touch further. */
const LIKELY = 6;
const OTHER = 'other';
/** More would only push away what was typed. */
const MOST_FOUND = 8;

type Props = { ingredient: DraftIngredient; onChange: (ingredient: DraftIngredient) => void; onRemove: () => void; onClose: () => void };

/** Everything about an ingredient. Every change counts at once. */
export function IngredientSheet({ ingredient, onChange, onRemove, onClose }: Props) {
  const { t } = useTranslation('recipes');
  const c = useColors();
  const { rename } = useIngredientWords();
  const aisle = useAisleOf(ingredient);
  /** Comes back when nothing is written. */
  const [opened, setOpened] = useState(ingredient);
  const written = (ingredient.label ?? ingredient.name).trim();
  const [name, setName] = useState(written);
  const [isChoosing, setIsChoosing] = useState(false);

  if (isChoosing) {
    return (
      <ProductSearch
        onBack={() => setIsChoosing(false)}
        onPick={(option) => {
          const next = { ...ingredient, ...chosen(option) };
          onChange(next);
          setOpened(next);
          setName(next.name.trim());
          setIsChoosing(false);
        }}
      />
    );
  }
  return (
    <View style={s.sheet}>
      <View style={s.head}>
        <AisleIcon aisle={aisle} isLarge />
        <TextInput
          accessibilityLabel={t('ingredient_name')}
          maxFontSizeMultiplier={MOST.title2}
          multiline
          onBlur={() => setName(written)}
          onChangeText={(text) => {
            const line = text.replace(/\s*\n\s*/g, ' ');
            setName(line);
            onChange({ ...ingredient, ...rename(opened, line) });
          }}
          returnKeyType="default"
          {...caret(c.active)}
          submitBehavior="blurAndSubmit"
          style={[inField(type.title2), s.name, { color: c.onSurface }]}
          value={name}
        />
        <CloseButton onPress={onClose} />
      </View>
      {/* Other units for another product. */}
      <Amounts key={ingredient.product_id ?? 'new'} ingredient={ingredient} onChange={onChange} />
      <OptionRows
        options={[
          { name: t('product'), Icon: Package, value: ingredient.name.trim(), onPress: () => setIsChoosing(true) },
          { name: t('ingredient_remove'), Icon: Trash2, isDestructive: true, onPress: onRemove },
        ]}
        style={{ marginHorizontal: MARGIN }}
      />
    </View>
  );
}

function Amounts({ ingredient, onChange }: Pick<Props, 'ingredient' | 'onChange'>) {
  const { t } = useTranslation('recipes');
  const { format } = useAmounts();
  const measureName = useMeasureName();
  const { units, isKnown, convert } = useIngredientUnits(ingredient);
  const { quantity, unit } = ingredient;
  const [first] = useState({ quantity, unit });
  const [areAllShown, setAreAllShown] = useState(false);
  // The chosen one is always in sight.
  const shown = areAllShown ? units : units.filter((one, index) => index < LIKELY || one === unit);

  const choose = (next: string) => {
    if (next === OTHER) return setAreAllShown(true);
    if (next === unit) return;
    if (next === TO_TASTE) return onChange({ ...ingredient, quantity: null, unit: TO_TASTE });
    const same = quantity && unit ? convert(quantity, unit, next) : null;
    onChange({ ...ingredient, quantity: same ?? (next === first.unit ? first.quantity : null) ?? START[next] ?? 1, unit: next });
  };
  return (
    <>
      {quantity !== null && (
        <View style={{ paddingHorizontal: MARGIN }}>
          <AmountStepper
            size="large"
            amount={{ count: quantity, unit: unit ?? '' }}
            label={ingredient.name}
            onChange={(next) => onChange({ ...ingredient, quantity: next.count, unit: next.unit || null })}
          />
        </View>
      )}
      <Chips
        options={areAllShown || !isKnown ? shown : [...shown, OTHER]}
        chosen={unit ?? undefined}
        onChoose={choose}
        nameOf={(one) => (one === OTHER ? t('other_unit') : one === TO_TASTE ? format(null, one) : measureName(one))}
      />
    </>
  );
}

function ProductSearch({ onBack, onPick }: { onBack: () => void; onPick: (option: ProductOption) => void }) {
  const { t } = useTranslation(['recipes', 'common']);
  const c = useColors();
  const { height } = useWindowDimensions();
  const focus = useFocus();
  // To the ingredient, and not out of the whole sheet.
  useBackButton(true, onBack);
  const [query, setQuery] = useState('');
  // The field never waits for the rows.
  const word = useDeferredValue(query);
  const { options, foundBy, typed, isNew } = useProductSearch(word);
  return (
    // As high as with many results, so that the sheet does not jump under the keyboard.
    <View style={[s.sheet, { minHeight: height * 0.75 }]}>
      <View style={s.head}>
        <TopButton label={t('common:back')} Icon={ChevronLeft} onPress={onBack} />
        <TextInput
          {...focus}
          accessibilityLabel={t('product_search')}
          autoCorrect={false}
          maxFontSizeMultiplier={1.6}
          onChangeText={setQuery}
          onSubmitEditing={() => typed && onPick(typed)}
          placeholder={t('product_search')}
          placeholderTextColor={c.onSurfaceMuted}
          returnKeyType="default"
          {...caret(c.active)}
          style={[inField(type.headline), s.field, { color: c.onSurface, backgroundColor: c.field, borderColor: c.cardOutline }]}
          value={query}
        />
      </View>
      <View>
        {options.slice(0, MOST_FOUND).map((option) => (
          <FoundProduct key={option.id ?? option.name} option={option} query={word} foundBy={foundBy.get(option)} onPress={() => onPick(option)} />
        ))}
        {isNew && typed && <FoundProduct isNew option={typed} query={word} onPress={() => onPick(typed)} />}
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  sheet: { paddingTop: 28, gap: 20 },
  head: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingHorizontal: MARGIN },
  name: { flex: 1, minHeight: 44, padding: 0, paddingTop: 8, paddingBottom: 8 },
  field: { flex: 1, borderWidth: 1, minHeight: 44, borderRadius: 22, paddingHorizontal: 16, paddingVertical: 0 },
});
