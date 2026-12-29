import { useState } from 'react';
import type { Added, Adding } from '@/components/add-item/adding';
import { toListQuantity } from '@/components/add-item/amounts';
import { useAddToList, useList } from '@/data/list';
import { findOpenRow, isSameProduct } from '@/data/list-rows';
import type { ProductOption } from '@/data/products';

type Thing = Added & Pick<ReturnType<ReturnType<typeof useAddToList>>, 'undo' | 'change'>;

/** Works also without a connection: the changes wait on this phone. */
export function useListAdding(): Adding {
  const list = useList();
  const rows = list.data ?? [];
  const add = useAddToList();
  const [things, setThings] = useState<Thing[]>([]);
  // Bought or removed since then, it is written anew. While the List is not there, nobody knows that.
  const added = things.filter(({ option }) => !list.data || findOpenRow(rows, option));
  const others = (option: ProductOption) => things.filter((thing) => !isSameProduct(thing.option, option));

  return {
    added,
    put: (option, { amountFor, isWritten, isFrozen }) => {
      const amount = amountFor(option);
      const quantity = isWritten ? toListQuantity(amount, option) : undefined;
      const earlier = added.find((thing) => isSameProduct(thing.option, option));
      if (earlier && !quantity) return true;
      if (earlier && quantity) {
        setThings([{ ...earlier, amount, ...earlier.change(quantity) }, ...others(option)]);
        return true;
      }
      const wasThere = !!findOpenRow(rows, option);
      const { undo, change } = add(option, quantity);
      setThings([{ option, amount, isFrozen, wasThere, undo, change }, ...others(option)]);
      return true;
    },
    takeBack: (option) => {
      added.find((thing) => isSameProduct(thing.option, option))?.undo();
      setThings(others(option));
    },
  };
}
