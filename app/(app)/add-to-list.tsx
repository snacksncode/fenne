import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { rowQuantity } from '@/components/list/quantity';
import { FoundProducts } from '@/components/products/found-products';
import { SearchPage } from '@/components/native/search-page';
import { useAmounts } from '@/components/products/amounts';
import { useAddToList, useList } from '@/data/list';
import { findOpenRow } from '@/data/list-rows';
import { useProductSearch, type ProductOption } from '@/data/products';

/** Writing things on the list, one after another. A second touch takes back what has just been added. */
export default function AddToListScreen() {
  const { t } = useTranslation(['common', 'list']);
  const amounts = useAmounts();
  const [query, setQuery] = useState('');
  const { options, typed, isNew } = useProductSearch(query);
  const { data: rows = [] } = useList();
  const add = useAddToList();
  // Recently bought things that already wait on the list are of no use, but those added now stay in their places.
  const [listedBefore] = useState(rows);
  const [added, setAdded] = useState<{ option: ProductOption; undo: () => void }[]>([]);

  const pick = (option: ProductOption) => {
    const earlier = added.find((other) => other.option.name === option.name);
    if (earlier) {
      earlier.undo();
      return setAdded(added.filter((other) => other !== earlier));
    }
    const { undo } = add(option);
    setAdded([{ option, undo }, ...added]);
    setQuery('');
  };

  const isQueried = !!query.trim();
  const recent = options.filter(
    (option) => !findOpenRow(listedBefore, option) && !added.some((other) => other.option.name === option.name)
  );
  const toFound = (option: ProductOption) => {
    const row = findOpenRow(rows, option);
    return { option, isPicked: !!row, value: row && rowQuantity(row, amounts, t('list:pieces')) };
  };
  return (
    <SearchPage
      title={t('list:add')}
      placeholder={t('list:add_example')}
      query={query}
      onQueryChange={setQuery}
      onSubmit={typed ? () => pick(typed) : undefined}
    >
      <FoundProducts
        query={query}
        added={isQueried ? [] : added.map(({ option }) => toFound(option))}
        found={(isQueried ? options : recent).map(toFound)}
        typed={isNew ? typed : null}
        onPick={pick}
      />
    </SearchPage>
  );
}
