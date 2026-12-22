import { useRouter } from 'expo-router';
import { ChevronRight, Pencil } from 'lucide-react-native';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import { unique } from 'remeda';
import { ProductSearch } from '@/components/product-search/product-search';
import { amountText, parseAmount, useAmounts, useMeasureName } from '@/components/products/amounts';
import { Button } from '@/components/ui/button';
import { Chips } from '@/components/ui/chips';
import { ListRow } from '@/components/ui/list-row';
import { aisleIcon } from '@/components/ui/aisle';
import { Icon } from '@/components/ui/icon';
import { Sheet } from '@/components/ui/sheet';
import { TextField } from '@/components/ui/text-field';
import {
  useCatalog,
  useConversions,
  useProducts,
  useProductSearch,
  type ProductDTO,
  type ProductOption,
} from '@/data/products';
import { createStyles } from '@/hooks/use-styles';
import type { DraftIngredient } from '@/lib/recipe-draft';
import { useSheets, type SheetProps } from '@/lib/sheet-context';
import { nameKey } from '@/utils/name-key';

export type IngredientSheetData = {
  /** The one to change. Without it, the sheet adds one after another. */
  ingredient?: DraftIngredient;
  onSave: (ingredient: DraftIngredient) => void;
  onRemove?: () => void;
};

const KITCHEN = ['łyżka', 'łyżeczka', 'szklanka', 'garść', 'szczypta', 'do smaku'];

/** First what, then how much. The keyboard stays all the time, so many ingredients can be written in a row. */
export function IngredientSheet({ data: { ingredient, onSave, onRemove } }: SheetProps<'recipe-ingredient'>) {
  const { t } = useTranslation('recipes');
  const { dismiss } = useSheets();
  const router = useRouter();
  const [edited, setEdited] = useState(ingredient ?? null);
  const [isSearching, setIsSearching] = useState(!ingredient);

  const save = (changed: DraftIngredient) => {
    onSave(changed);
    if (ingredient) return void dismiss('recipe-ingredient');
    setEdited(null);
    setIsSearching(true);
  };
  const openProduct = async (changed: DraftIngredient) => {
    onSave(changed);
    await dismiss('recipe-ingredient');
    router.push({ pathname: '/product/[id]', params: { id: changed.product_id! } });
  };
  return (
    <Sheet title={edited && !isSearching ? (edited.label ?? edited.name) : t('ingredient')} isTall>
      {edited && !isSearching ? (
        <Amount
          ingredient={edited}
          onChangeProduct={() => setIsSearching(true)}
          onSave={save}
          onOpenProduct={edited.product_id ? openProduct : undefined}
          onRemove={
            onRemove &&
            (() => {
              onRemove();
              void dismiss('recipe-ingredient');
            })
          }
        />
      ) : (
        <Search
          onPick={(option, label) => {
            const { id, name } = option;
            setEdited({ quantity: null, unit: null, ...edited, product_id: id, name, label });
            setIsSearching(false);
          }}
        />
      )}
    </Sheet>
  );
}

function Search({ onPick }: { onPick: (option: ProductOption, label: string | null) => void }) {
  const { t } = useTranslation('recipes');
  const [query, setQuery] = useState('');
  const { options, typed, isNew } = useProductSearch(query);
  // "Cukier puder do posypania" stays as it was written, also when it is a known product under another name.
  const pickTyped = () => typed && onPick(typed, nameKey(typed.name) === nameKey(query) ? null : query.trim());
  return (
    <ProductSearch
      query={query}
      onQueryChange={setQuery}
      placeholder={t('ingredient_example')}
      products={options.map(({ name, aisle }) => ({ key: name, name, aisle }))}
      onPick={({ key }) => onPick(options.find(({ name }) => name === key)!, null)}
      onSubmit={typed ? pickTyped : undefined}
      onCreate={isNew ? pickTyped : undefined}
    />
  );
}

type AmountProps = {
  ingredient: DraftIngredient;
  onChangeProduct: () => void;
  onSave: (ingredient: DraftIngredient) => void;
  /** Also saves, so that the amount is not lost. A product that is only a name yet has nothing to open. */
  onOpenProduct?: (ingredient: DraftIngredient) => void;
  onRemove?: () => void;
};

function Amount({ ingredient, onChangeProduct, onSave, onOpenProduct, onRemove }: AmountProps) {
  const { t, i18n } = useTranslation(['recipes', 'home']);
  const styles = useStyles();
  const measureName = useMeasureName();
  const { format } = useAmounts();
  const { data: products = [] } = useProducts();
  const { data: catalog } = useCatalog();
  const product = products.find(({ id }) => id === ingredient.product_id);
  const entry = catalog?.produkty.find(({ pl, en }) => [pl, en].includes(ingredient.name));
  const base = product?.unit ?? entry?.baza ?? 'szt.';
  const aisle = product?.aisle ?? entry?.dzial ?? 'inne';
  const units = useUnits(product, base, ingredient.unit, aisle === 'przyprawy');

  const [text, setText] = useState(amountText(ingredient.quantity, i18n.language));
  const [unit, setUnit] = useState(ingredient.unit ?? base);
  const [isUnitChosen, setIsUnitChosen] = useState(!!ingredient.unit);
  const [label, setLabel] = useState(ingredient.label ?? '');
  const [error, setError] = useState<string | null>(null);

  const submit = (send: (changed: DraftIngredient) => void) => {
    const typed = parseAmount(text);
    if (text.trim() && !typed) return setError(t('home:wrong_amount'));
    // "Szczypta" alone is one, and nothing at all is fine too.
    const isMeasure = isUnitChosen && KITCHEN.includes(unit);
    const quantity = unit === 'do smaku' ? null : (typed ?? (isMeasure ? 1 : null));
    send({
      ...ingredient,
      quantity,
      unit: quantity !== null || unit === 'do smaku' ? unit : null,
      label: label.trim() && label.trim() !== ingredient.name ? label.trim() : null,
      uncertain: false,
    });
  };
  return (
    <View style={styles.form}>
      <TextField
        label={t('how_much')}
        value={unit === 'do smaku' ? '' : text}
        onChangeText={(value) => {
          setError(null);
          setText(value);
          if (unit === 'do smaku') setUnit(base);
        }}
        error={error}
        keyboardType="decimal-pad"
        autoFocus
        selectTextOnFocus
      />
      <View style={styles.wide}>
        <Chips
          options={units.map((value) => ({ value, label: value === 'do smaku' ? format(null, value) : measureName(value) }))}
          value={unit}
          onChange={(value) => {
            setUnit(value);
            setIsUnitChosen(true);
          }}
        />
      </View>
      <Button title={t(onRemove ? 'done' : 'add')} onPress={() => submit(onSave)} />
      <View>
        <ListRow
          isInSheet
          name={ingredient.name}
          leading={<Icon of={aisleIcon(aisle)} color="textMuted" />}
          trailing={<Icon of={Pencil} size={20} color="outline" />}
          action={
            onOpenProduct && {
              icon: ChevronRight,
              label: t('open_product', { name: ingredient.name }),
              onPress: () => submit(onOpenProduct),
            }
          }
          onPress={onChangeProduct}
        />
        <TextField label={t('own_name')} value={label} onChangeText={setLabel} style={styles.ownName} />
      </View>
      {onRemove && <Button variant="link" title={t('ingredient_remove')} onPress={onRemove} />}
    </View>
  );
}

/** The product's own units, then those from the kitchen, then all the others. */
function useUnits(product: ProductDTO | undefined, base: string, current: string | null, isSpice: boolean) {
  const { data: catalog } = useCatalog();
  const conversions = useConversions({ conversions: product?.conversions ?? [], catalog_id: product?.catalog_id ?? null });
  return unique([
    ...(current ? [current] : []),
    // "Do smaku" and "szczypta" first.
    ...(isSpice ? KITCHEN.toReversed() : []),
    base,
    ...conversions.flatMap(({ miara, baza }) => [miara, baza]),
    ...KITCHEN,
    ...(catalog?.miary ?? []).map(({ id }) => id),
  ]);
}

const useStyles = createStyles(() => ({
  form: { gap: 16, paddingBottom: 24 },
  wide: { marginHorizontal: -22 },
  ownName: { paddingTop: 8 },
}));
