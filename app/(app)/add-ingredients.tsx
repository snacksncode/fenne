import { Stack, useNavigation, useRouter } from 'expo-router';
import { useAtomValue } from 'jotai';
import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ScrollView } from 'react-native';
import type { SearchBarCommands } from 'react-native-screens';
import { capitalize } from 'remeda';
import { PageButtons } from '@/components/native/page';
import { useAmounts, useWrittenMeasures } from '@/components/products/amounts';
import { FoundProducts } from '@/components/products/found-products';
import { addingAtom } from '@/components/recipes/adding';
import { readIngredient } from '@/components/recipes/read-ingredient';
import { useProductSearch, type ProductOption } from '@/data/products';
import { useKeyboardOpen } from '@/hooks/use-keyboard-open';
import type { DraftIngredient } from '@/lib/recipe-draft';
import { useSheets } from '@/lib/sheet-context';

type Added = { option: ProductOption; ingredient: DraftIngredient };

/**
 * Writing ingredients, one after another, with an amount or without. A second touch takes one back.
 * It is like `SearchPage`, but the keyboard also comes back after the sheet with the amount.
 */
export default function AddIngredientsScreen() {
  const { t } = useTranslation(['recipes', 'common']);
  const router = useRouter();
  const { isKeyboardOpen } = useKeyboardOpen();
  const { present } = useSheets();
  const { format } = useAmounts();
  const { onChange, isOne } = useAtomValue(addingAtom);
  const [query, setQuery] = useState('');
  const [added, setAdded] = useState<Added[]>([]);
  const read = readIngredient(query, useWrittenMeasures());
  const { options, typed, isNew } = useProductSearch(read.name);

  const bar = useRef<SearchBarCommands>(null);
  const navigation = useNavigation();
  // The system ignores the focus before the screen has slid in.
  useEffect(() => navigation.addListener('transitionEnd' as never, () => bar.current?.focus()), [navigation]);

  const keep = (next: Added[]) => {
    setAdded(next);
    onChange(next.map(({ ingredient }) => ingredient));
  };
  const amountOf = ({ unit }: ProductOption) => ({ quantity: read.quantity, unit: read.quantity === null ? null : (read.unit ?? unit) });

  const pick = async (found: ProductOption) => {
    // A new product gets its name from here.
    const option = found.id === null ? { ...found, name: capitalize(found.name) } : found;
    const ingredient = { product_id: option.id, name: option.name, label: null, ...amountOf(option) };
    const others = added.filter((other) => other.option.name !== option.name);
    keep([...others, { option, ingredient }]);
    if (isOne) return router.back();
    setQuery('');
    bar.current?.clearText();
    // Nobody measures spices, and an amount that was written is already there.
    if (ingredient.quantity === null && option.aisle !== 'przyprawy') {
      const measured = await present('recipe-ingredient', { data: { ingredient, isNew: true } });
      if (typeof measured === 'object') keep([...others, { option, ingredient: measured }]);
    }
    bar.current?.focus();
  };
  const submit = () => {
    // "2 łyżki masła" means butter and not something new.
    const meant = isNew && read.isAmountFirst ? (options[0] ?? typed) : typed;
    if (meant) void pick(meant);
  };

  const isQueried = !!query.trim();
  return (
    <>
      <Stack.Screen options={{ title: t(isOne ? 'product' : 'ingredient_add') }} />
      <PageButtons
        left={isOne ? [{ label: t('common:close'), symbol: 'close', onPress: () => router.back() }] : []}
        right={isOne ? [] : [{ label: t('common:close'), symbol: 'check', isMain: true, onPress: () => router.back() }]}
      />
      <Stack.SearchBar
        ref={bar}
        placeholder={t('ingredient_example')}
        autoCapitalize="none"
        placement="stacked"
        hideNavigationBar={false}
        hideWhenScrolling={false}
        obscureBackground={false}
        onChangeText={({ nativeEvent }) => setQuery(nativeEvent.text)}
        onCancelButtonPress={() => setQuery('')}
        onSearchButtonPress={submit}
      />
      <ScrollView
        contentInsetAdjustmentBehavior="automatic"
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ paddingBottom: isKeyboardOpen ? 380 : 32 }}
      >
        {isQueried ? (
          <FoundProducts
            query={read.name}
            added={[]}
            found={options.map((option) => {
              const { quantity, unit } = amountOf(option);
              return { option, isPicked: false, value: format(quantity, unit) };
            })}
            typed={isNew ? typed : null}
            onPick={(option) => void pick(option)}
          />
        ) : (
          <FoundProducts
            query=""
            added={added.toReversed().map(({ option, ingredient: { quantity, unit } }) => ({
              option,
              isPicked: true,
              value: format(quantity, unit),
            }))}
            found={[]}
            typed={null}
            onPick={(option) => keep(added.filter((other) => other.option !== option))}
          />
        )}
      </ScrollView>
    </>
  );
}
