import { useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { uniqueBy } from 'remeda';
import type { Added, Adding, Wanted } from '@/components/add-item/adding';
import { toStock } from '@/components/add-item/amounts';
import { useOnce } from '@/components/native/use-once';
import { useShownHome, useStockAdding } from '@/data/home';
import { isSameProduct } from '@/data/list-rows';
import { type ProductDTO, type ProductOption, useMergeProducts, useProducts, useSplitProduct } from '@/data/products';
import { useAttempt } from '@/hooks/use-attempt';
import { inBase } from '@/lib/amount';
import { showError, showMessage } from '@/lib/message';
import { nameKey } from '@/utils/name-key';

/** `entry` of the history is missing while it is being saved. */
type Thing = Added & { entry: number | null };
/** A new name that looks like a typo of a product that is already there. */
type Similar = { added: ProductDTO; other: ProductDTO };

/** What was not bought. It shows at once and is taken back when the server refuses it. */
export function useHomeAdding() {
  const { t } = useTranslation(['home', 'products']);
  const { data: items = [] } = useShownHome();
  const { data: products = [] } = useProducts();
  const { create, setUnit, add, undo, refresh } = useStockAdding();
  const merge = useMergeProducts();
  const split = useSplitProduct();
  const attempt = useAttempt();
  const [added, setAdded] = useState<Thing[]>([]);
  const [similar, setSimilar] = useState<Similar | null>(null);
  /** Names that are being saved. A quick second touch comes before the screen is drawn again. */
  const saving = useRef(new Set<string>());
  /** By their names, whether things were at home before they were added here. */
  const before = useRef(new Map<string, boolean>());
  const without = (option: ProductOption) => (all: Thing[]) => all.filter((thing) => !isSameProduct(thing.option, option));
  const earlierOf = (option: ProductOption) => added.find((thing) => isSameProduct(thing.option, option));

  const run = (option: ProductOption, failure: 'not_added' | 'not_undone', change: () => Promise<void>, onFail?: () => void) => {
    const key = nameKey(option.name);
    if (saving.current.has(key)) return false;
    saving.current.add(key);
    void change()
      .catch((error: unknown) => {
        onFail?.();
        showError(error, t, { what: t(failure, { name: option.name.trim() }) });
      })
      .finally(() => {
        saving.current.delete(key);
        refresh(option.id === null);
      });
    return true;
  };

  /** Saves it in the history, with its product first when that one is new. */
  const send = async (thing: Thing, { amountFor, isFrozen }: Wanted, earlier?: Thing) => {
    const { option } = thing;
    const created = option.id === null ? await create(option) : null;
    let product = { ...option, ...created?.product, id: created?.product.id ?? option.id! };
    // Nobody knows how something quite new is counted, so it is as it was written: "syrop babci 2 l".
    const { unit } = toStock(amountFor(product)) ?? product;
    const written = inBase({ count: 0, unit }).unit as ProductOption['unit'];
    if (created?.product.catalog_id === null && written !== product.unit) product = { ...product, ...(await setUnit(product.id, written)) };
    const amount = amountFor(product);
    const entry = await add({ product_id: product.id, ...toStock(amount), ...(isFrozen && { frozen: true }), ...(earlier && { replaces: earlier.entry! }) });
    setAdded((others) => others.map((one) => (one === thing ? { ...one, option: { ...option, id: product.id }, amount, entry: entry.id } : one)));
    const other = products.find(({ id }) => id === created?.similarId);
    setSimilar(created && other ? { added: created.product, other } : null);
  };
  const save = async (option: ProductOption, wanted: Wanted) => {
    const earlier = earlierOf(option);
    const key = nameKey(option.name);
    const wasThere = before.current.get(key) ?? items.some(({ product }) => product.id === option.id);
    before.current.set(key, wasThere);
    const thing: Thing = { option, amount: wanted.amountFor(option), isFrozen: wanted.isFrozen, wasThere, entry: null };
    setAdded((others) => [thing, ...without(option)(others)]);
    try {
      await send(thing, wanted, earlier);
    } catch (error) {
      setAdded((others) => [...(earlier ? [earlier] : []), ...others.filter((one) => one !== thing)]);
      throw error;
    }
  };

  const adding: Adding = {
    added,
    put: (option, wanted, onFail) => (earlierOf(option) && !wanted.isWritten ? true : run(option, 'not_added', () => save(option, wanted), onFail)),
    takeBack: (option) => {
      const earlier = earlierOf(option);
      if (!earlier) return;
      run(option, 'not_undone', async () => {
        setAdded(without(option));
        try {
          await undo(earlier.entry!);
        } catch (error) {
          setAdded((others) => [earlier, ...others]);
          throw error;
        }
      });
    },
  };

  /** Both become one product. What was added stands then under the name of the one that stays. */
  const combine = useOnce(() => {
    if (!similar) return;
    return attempt(async () => {
      const kept = await merge.mutateAsync({ id: similar.other.id, otherId: similar.added.id });
      const gone = kept.id === similar.other.id ? similar.added : similar.other;
      const isEither = ({ option }: Thing) => option.id === similar.added.id || option.id === similar.other.id;
      const joined = uniqueBy(added.map((one) => (isEither(one) ? { ...one, option: kept } : one)), ({ option }) => option.id);
      setSimilar(null);
      setAdded(joined);
      showMessage({
        text: t('products:merge_done', { name: gone.name }),
        undo: async () => {
          await split.mutateAsync({ id: kept.id, name: gone.name });
          setAdded((now) => [...now.filter((one) => !joined.includes(one)), ...added]);
        },
      });
    });
  });

  return { adding, similar, combine, refuse: () => setSimilar(null) };
}
