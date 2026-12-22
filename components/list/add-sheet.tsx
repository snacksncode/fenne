import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { quantityText } from '@/components/list/quantity';
import { ProductSearch } from '@/components/product-search/product-search';
import { useAmounts } from '@/components/products/amounts';
import { Sheet } from '@/components/ui/sheet';
import { useAddToList, useList } from '@/data/list';
import { findOpenRow } from '@/data/list-rows';
import { useProductSearch, type ProductOption } from '@/data/products';
import { showMessage } from '@/lib/message';

const toChoice = (option: ProductOption) => ({ ...option, key: String(option.id ?? option.name) });

/** Writing things on the list, one after another. */
export function AddSheet() {
  const { t } = useTranslation(['common', 'list']);
  const { format } = useAmounts();
  const [query, setQuery] = useState('');
  const { options, typed, isNew } = useProductSearch(query);
  const { data: rows = [] } = useList();
  const add = useAddToList();
  // Recently bought things that already wait on the list are of no use, but those added now stay in their places.
  const [listedBefore] = useState(rows);
  const products = query.trim() ? options : options.filter((option) => !findOpenRow(listedBefore, option));

  const pick = (option: ProductOption) => {
    const { row, undo } = add(option);
    showMessage({ text: t('list:on_list', { name: `${option.name} ${quantityText(row, format)}`.trim() }), undo });
    setQuery('');
  };

  return (
    <Sheet title={t('list:add')} isTall>
      <ProductSearch
        query={query}
        onQueryChange={setQuery}
        placeholder={t('list:add_example')}
        products={products.map(toChoice)}
        picked={products.filter((option) => findOpenRow(rows, option)).map((option) => toChoice(option).key)}
        onPick={({ key }) => pick(products.find((option) => toChoice(option).key === key)!)}
        onSubmit={typed ? () => pick(typed) : undefined}
        onCreate={typed && isNew ? () => pick(typed) : undefined}
      />
    </Sheet>
  );
}
