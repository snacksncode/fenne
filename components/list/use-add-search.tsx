import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { rowQuantity, writtenQuantity } from '@/components/list/quantity';
import type { BarProps } from '@/components/native/bottom-bar';
import { useAmounts } from '@/components/products/amounts';
import { FoundProducts } from '@/components/products/found-products';
import { useWrittenProduct } from '@/components/products/use-written-product';
import { quantityOf, useAddToList, useList, useSetListQuantity, type ListItemDTO, type Quantity } from '@/data/list';
import { addRow, findOpenRow, isSameProduct } from '@/data/list-rows';
import type { ProductOption } from '@/data/products';

type Added = {
  /** Of its row on the list. */
  id: string;
  option: ProductOption;
  undo: () => void;
  /** What was on the list before, when it was there already. */
  previous?: Quantity;
};

/** The field of the List: writing things one after another. A second touch takes back what has just been added. */
export function useAddSearch(): BarProps['search'] & object {
  const { t } = useTranslation('list');
  const amounts = useAmounts();
  const [query, setQuery] = useState('');
  const read = useWrittenProduct(query);
  const { options, foundBy } = read.found;
  const list = useList();
  const rows = list.data ?? [];
  const add = useAddToList();
  const setQuantity = useSetListQuantity();
  // Recently bought things that already wait on the list are of no use, but those added now stay in their places.
  const [listedBefore, setListedBefore] = useState<ListItemDTO[]>([]);
  const [added, setAdded] = useState<Added[]>([]);

  /** Only a second touch of what was just added takes it back. Writing it again never does, but it can say how much. */
  const pick = (option: ProductOption, isTouch: boolean) => {
    const quantity = writtenQuantity(option, read);
    const row = findOpenRow(rows, option);
    // Bought or removed since then, it is written anew. While the List is not there, nobody knows that.
    const earlier = row || !list.data ? added.find((other) => isSameProduct(other.option, option)) : undefined;
    if (earlier && !quantity && isTouch) {
      earlier.undo();
      return setAdded(added.filter((other) => other !== earlier));
    }
    if (earlier && quantity) {
      setQuantity(earlier.id, quantity);
      const { previous } = earlier;
      // Taking away only what was added first would leave a part of the new number.
      const undo = previous ? () => setQuantity(earlier.id, previous) : earlier.undo;
      setAdded(added.map((other) => (other === earlier ? { ...earlier, undo } : other)));
    } else if (!earlier) {
      const { row: made, undo } = add(option, quantity);
      setAdded([{ id: made.id, option, undo, previous: row && quantityOf(row) }, ...added.filter((other) => !isSameProduct(other.option, option))]);
    }
    setQuery('');
  };
  // "Jajek" are the eggs already known. Something really new can be touched under them.
  const written = read.created ? (read.found.meant ?? read.created) : read.taken;

  const isQueried = !!query.trim();
  const recent = options.filter(
    (option) => !findOpenRow(listedBefore, option) && !added.some((other) => isSameProduct(other.option, option))
  );
  const toFound = (option: ProductOption) => {
    // What is being written now, or else what already waits on the list.
    const quantity = writtenQuantity(option, read);
    const listed = quantity ? undefined : findOpenRow(rows, option);
    const row = quantity ? addRow([], { id: '', product: option, at: '', quantity })[0] : listed;
    const isPicked = list.data ? !!listed : !quantity && added.some((other) => isSameProduct(other.option, option));
    return { option, isPicked, value: row && rowQuantity(row, amounts, t('pieces')), foundBy: foundBy.get(option) };
  };
  const found = (isQueried ? options : recent).map(toFound);
  const isEmpty = !isQueried && !added.length && !found.length;
  return {
    placeholder: t('add_example'),
    query,
    onChange: setQuery,
    onSubmit: () => written && pick(written, false),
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
        onPick={(option) => pick(option, option !== read.created)}
      />
    ),
  };
}
