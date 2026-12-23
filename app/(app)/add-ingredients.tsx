import { useRouter } from 'expo-router';
import { useAtomValue } from 'jotai';
import { useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { TextInputInstance } from 'react-native';
import { capitalize } from 'remeda';
import { SearchPage } from '@/components/native/search-page';
import { SkeletonRows } from '@/components/native/skeleton';
import { Pending } from '@/components/native/states';
import { useAmounts } from '@/components/products/amounts';
import { FoundProducts } from '@/components/products/found-products';
import { useWrittenProduct } from '@/components/products/use-written-product';
import { addingAtom } from '@/components/recipes/adding';
import { useProducts, type ProductOption } from '@/data/products';
import { useDelayed } from '@/hooks/use-delayed';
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
  const read = useWrittenProduct(query);
  const products = useProducts();
  const isPending = useDelayed(!products.data) || !products.data;
  // Until they are here, nobody knows whether what was written is new. When they fail, it can still be added.
  const isWaiting = isPending && products.fetchStatus === 'fetching';
  const { options, foundBy } = read.found;

  const field = useRef<TextInputInstance>(null);
  const keep = (next: Added[]) => {
    setAdded(next);
    onChange(next.map(({ ingredient }) => ingredient));
  };
  // "Do smaku" is a unit without a quantity.
  const amountOf = ({ unit }: ProductOption) => ({ quantity: read.quantity, unit: read.quantity === null ? read.unit : (read.unit ?? unit) });

  const isLeaving = useRef(false);
  const pick = async (found: ProductOption) => {
    if (isLeaving.current) return;
    // A new product gets its name from here.
    const option = found.id === null ? { ...found, name: capitalize(found.name) } : found;
    const ingredient = { product_id: option.id, name: option.name, label: null, ...amountOf(option) };
    const others = added.filter((other) => other.option.name !== option.name);
    keep([...others, { option, ingredient }]);
    if (isOne) {
      // A second touch would close the form too.
      isLeaving.current = true;
      return router.back();
    }
    setQuery('');
    // Nobody measures spices, and an amount that was written is already there.
    if (ingredient.quantity === null && !ingredient.unit && option.aisle !== 'przyprawy') {
      const measured = await present('recipe-ingredient', { data: { ingredient, isNew: true } });
      if (typeof measured === 'object') keep([...others, { option, ingredient: measured }]);
    }
    field.current?.focus();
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
      onSubmit={() => read.taken && void pick(read.taken)}
    >
      <FoundProducts
        query={read.name}
        added={isQueried ? [] : newest}
        found={isQueried && !isWaiting ? found : []}
        typed={isWaiting ? null : read.created}
        onPick={(option) =>
          isQueried ? void pick(option) : keep(added.filter((other) => other.option !== option))
        }
      />
      {isQueried && isPending && (
        <Pending query={products} what={t('products_not_loaded')} skeleton={<SkeletonRows start="tile" height="list" />} />
      )}
    </SearchPage>
  );
}
