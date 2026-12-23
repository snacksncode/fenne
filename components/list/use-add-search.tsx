import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { rowQuantity, writtenQuantity } from '@/components/list/quantity';
import type { BarProps } from '@/components/native/bottom-bar';
import { useAmounts } from '@/components/products/amounts';
import { FoundProducts } from '@/components/products/found-products';
import { useWrittenProduct } from '@/components/products/use-written-product';
import { useAddToList, useList, type ListItemDTO } from '@/data/list';
import { addRow, findOpenRow } from '@/data/list-rows';
import type { ProductOption } from '@/data/products';

type Added = { option: ProductOption; undo: () => void };

/** The field of the List: writing things one after another. A second touch takes back what has just been added. */
export function useAddSearch(): BarProps['search'] & object {
  const { t } = useTranslation('list');
  const amounts = useAmounts();
  const [query, setQuery] = useState('');
  const read = useWrittenProduct(query);
  const { options, foundBy } = read.found;
  const { data: rows = [] } = useList();
  const add = useAddToList();
  // Recently bought things that already wait on the list are of no use, but those added now stay in their places.
  const [listedBefore, setListedBefore] = useState<ListItemDTO[]>([]);
  const [added, setAdded] = useState<Added[]>([]);

  const pick = (option: ProductOption) => {
    const earlier = added.find((other) => other.option.name === option.name);
    if (earlier) {
      earlier.undo();
      return setAdded(added.filter((other) => other !== earlier));
    }
    const { undo } = add(option, writtenQuantity(option, read));
    setAdded([{ option, undo }, ...added]);
    setQuery('');
  };

  const isQueried = !!query.trim();
  const recent = options.filter(
    (option) => !findOpenRow(listedBefore, option) && !added.some((other) => other.option.name === option.name)
  );
  const toFound = (option: ProductOption) => {
    // What is being written now, or else what already waits on the list.
    const quantity = writtenQuantity(option, read);
    const listed = quantity ? undefined : findOpenRow(rows, option);
    const row = quantity ? addRow([], { id: '', product: option, at: '', quantity })[0] : listed;
    return { option, isPicked: !!listed, value: row && rowQuantity(row, amounts, t('pieces')), foundBy: foundBy.get(option) };
  };
  const found = (isQueried ? options : recent).map(toFound);
  const isEmpty = !isQueried && !added.length && !found.length;
  return {
    placeholder: t('add_example'),
    query,
    onChange: setQuery,
    onSubmit: () => read.taken && pick(read.taken),
    onOpenChange: (isOpen) => {
      if (!isOpen) return;
      setListedBefore(rows);
      setAdded([]);
    },
    // At the very beginning there is nothing to suggest, so the List stays.
    results: !isEmpty && (
      <FoundProducts
        query={read.name}
        added={isQueried ? [] : added.map(({ option }) => toFound(option))}
        found={found}
        typed={read.created}
        onPick={pick}
      />
    ),
  };
}
