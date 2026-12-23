import { useRouter } from 'expo-router';
import { useAtomValue } from 'jotai';
import { useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { TextInputInstance } from 'react-native';
import { capitalize } from 'remeda';
import { SearchPage } from '@/components/native/search-page';
import { useAmounts, useWrittenMeasures } from '@/components/products/amounts';
import { FoundProducts } from '@/components/products/found-products';
import { addingAtom } from '@/components/recipes/adding';
import { readIngredient } from '@/components/recipes/read-ingredient';
import { useProductSearch, type ProductOption } from '@/data/products';
import type { DraftIngredient } from '@/lib/recipe-draft';
import { useSheets } from '@/lib/sheet-context';

type Added = { option: ProductOption; ingredient: DraftIngredient };

/** Writing ingredients, one after another, with an amount or without. A second touch takes one back. */
export default function AddIngredientsScreen() {
  const { t } = useTranslation(['recipes', 'common']);
  const router = useRouter();
  const { present } = useSheets();
  const { format } = useAmounts();
  const { onChange, isOne } = useAtomValue(addingAtom);
  const [query, setQuery] = useState('');
  const [added, setAdded] = useState<Added[]>([]);
  const read = readIngredient(query, useWrittenMeasures());
  const { options, foundBy, typed, meant, isNew } = useProductSearch(read.name);

  const field = useRef<TextInputInstance>(null);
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
    // Nobody measures spices, and an amount that was written is already there.
    if (ingredient.quantity === null && option.aisle !== 'przyprawy') {
      const measured = await present('recipe-ingredient', { data: { ingredient, isNew: true } });
      if (typeof measured === 'object') keep([...others, { option, ingredient: measured }]);
    }
    field.current?.focus();
  };
  const submit = () => {
    // "2 łyżki masła" means butter and not something new.
    const picked = isNew && read.isAmountFirst ? (meant ?? options[0] ?? typed) : typed;
    if (picked) void pick(picked);
  };

  const isQueried = !!query.trim();
  const found = options.map((option) => {
    const { quantity, unit } = amountOf(option);
    return { option, isPicked: false, value: format(quantity, unit), foundBy: foundBy.get(option) };
  });
  const newest = added.toReversed().map(({ option, ingredient: { quantity, unit } }) => ({
    option,
    isPicked: true,
    value: format(quantity, unit),
  }));
  return (
    <SearchPage
      ref={field}
      title={t(isOne ? 'product' : 'ingredient_add')}
      placeholder={t('ingredient_example')}
      query={query}
      onQueryChange={setQuery}
      onSubmit={submit}
    >
      <FoundProducts
        query={read.name}
        added={isQueried ? [] : newest}
        found={isQueried ? found : []}
        typed={isNew && !(read.isAmountFirst && meant) ? typed : null}
        onPick={(option) =>
          isQueried ? void pick(option) : keep(added.filter((other) => other.option !== option))
        }
      />
    </SearchPage>
  );
}
