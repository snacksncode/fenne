import { useLocalSearchParams } from 'expo-router';
import { useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { uniqueBy } from 'remeda';
import { isTooMuch, unitOf, writtenStock } from '@/components/home/amounts';
import { useStockWords } from '@/components/home/use-stock-words';
import { Row } from '@/components/native/row';
import { SearchPage } from '@/components/native/search-page';
import { Section } from '@/components/native/section';
import { SkeletonRows } from '@/components/native/skeleton';
import { Empty, Pending } from '@/components/native/states';
import { FoundProducts } from '@/components/products/found-products';
import { useAttempt } from '@/components/products/use-changes';
import { useWrittenProduct } from '@/components/products/use-written-product';
import { useAddStock, useHome, useUndoMovement } from '@/data/home';
import {
  useCreateProduct,
  useMergeProducts,
  useProducts,
  useSplitProduct,
  useUpdateProduct,
  type ProductDTO,
  type ProductOption,
} from '@/data/products';
import { useDelayed } from '@/hooks/use-delayed';
import { errorMessage } from '@/i18n/error-messages';
import { ApiError } from '@/lib/errors';
import { showMessage } from '@/lib/message';

type Similar = { added: ProductDTO; other: ProductDTO };

/** `entry` is missing while it is being saved. */
type Added = { option: ProductOption; entry: number | null };

/** Things that were not bought. One tap adds what was written, or else a pack or a piece, or "some" when the pack is unknown. */
export function AddStock() {
  const { t } = useTranslation('home');
  const { name = '' } = useLocalSearchParams<{ name?: string }>();
  const [query, setQuery] = useState(name);
  const read = useWrittenProduct(query);
  const { options, foundBy } = read.found;
  const known = useProducts();
  const { data: products = [] } = known;
  const { data: items = [] } = useHome();
  const { amount: atHome, written, most } = useStockWords();
  const create = useCreateProduct();
  const update = useUpdateProduct();
  const add = useAddStock();
  const undo = useUndoMovement();
  /** What got here with its entry, so that a second tap takes it back. The newest first. */
  const [added, setAdded] = useState<Added[]>([]);
  const [similar, setSimilar] = useState<Similar | null>(null);
  /** Names that are being saved. A quick second tap comes before the screen is drawn again. */
  const saving = useRef(new Set<string>());

  /** Only a second touch takes back what was just added. Writing it again never does, but it can say how much. */
  const pick = async (option: ProductOption, isTouch: boolean) => {
    if (saving.current.has(option.name)) return;
    const earlier = added.find((other) => other.option.name === option.name);
    const stock = writtenStock(option, read);
    if (earlier && read.quantity === null && !isTouch) return setQuery('');
    const isTakenBack = earlier && read.quantity === null;
    if (!isTakenBack && stock && isTooMuch(stock)) return showMessage({ text: t('at_most', { amount: most(stock.unit) }) });
    saving.current.add(option.name);
    try {
      await (isTakenBack ? takeBack(earlier) : put(option, earlier));
    } catch (failure) {
      const error = failure as Error;
      const what = t(isTakenBack ? 'not_undone' : 'not_added', { name: option.name.trim() });
      showMessage({ text: `${what} ${errorMessage(error, t)}`, isOffline: !(error instanceof ApiError) });
    }
    saving.current.delete(option.name);
  };
  const without = (option: ProductOption) => (all: Added[]) => all.filter((other) => other.option.name !== option.name);

  const takeBack = async (earlier: Added) => {
    setAdded(without(earlier.option));
    try {
      await undo.mutateAsync({ id: earlier.entry!, undone: true });
    } catch (error) {
      setAdded((others) => [earlier, ...others]);
      throw error;
    }
  };

  /** `earlier` is what the new amount replaces. */
  const put = async (option: ProductOption, earlier: Added | undefined) => {
    setAdded((others) => [{ option, entry: null }, ...without(option)(others)]);
    setQuery('');
    let left = earlier;
    try {
      if (earlier) await undo.mutateAsync({ id: earlier.entry!, undone: true });
      left = undefined;
      const created = option.id === null ? await create.mutateAsync(option.name) : null;
      let product = created?.product ?? { ...option, id: option.id! };
      let stock = writtenStock(product, read);
      // Nobody knows how something quite new is counted, so it is as it was written: "syrop babci 2 l".
      if (created?.product.catalog_id === null && stock && unitOf(stock) !== product.unit) {
        product = await update.mutateAsync({ id: product.id, unit: unitOf(stock) });
        stock = writtenStock(product, read);
      }
      const entry = await add.mutateAsync({ product_id: product.id, ...stock });
      setAdded((others) =>
        others.map((one) => (one.option.name === option.name ? { option: { ...option, id: product.id }, entry: entry.id } : one))
      );
      const other = products.find(({ id }) => id === created?.similarId);
      setSimilar(created && other ? { added: created.product, other } : null);
    } catch (error) {
      setAdded((others) => [...(left ? [left] : []), ...without(option)(others)]);
      // What was written comes back, unless the next thing is already being written.
      setQuery((now) => now || query);
      throw error;
    }
  };

  /** Both rows become the one of the product that stays. Gives the way back. */
  const join = ({ added: written, other }: Similar, kept: ProductDTO) => {
    setSimilar(null);
    const isEither = ({ option }: { option: ProductOption }) => option.id === written.id || option.id === other.id;
    const joined = uniqueBy(
      added.map((one) => (isEither(one) ? { ...one, option: kept } : one)),
      ({ option }) => option.id
    );
    setAdded(joined);
    return () => setAdded((now) => [...now.filter((one) => !joined.includes(one)), ...added]);
  };

  const isQueried = !!query.trim();
  const toFound = (option: ProductOption) => {
    const item = items.find(({ product }) => product.id === option.id);
    const stock = writtenStock(option, read) ?? undefined;
    return {
      option,
      isPicked: added.some((other) => other.option.name === option.name),
      foundBy: foundBy.get(option),
      // What is being written now, or else what is already there.
      value: isQueried && read.quantity !== null ? stock && written(stock) : item?.fresh ? atHome(item, 'fresh') : undefined,
    };
  };
  // "Jajek" are the eggs already known. Something really new can be touched under them.
  const taken = read.created ? (read.found.meant ?? read.created) : read.taken;
  const recent = options.filter(({ name }) => !added.some(({ option }) => option.name === name));
  const isWaiting = useDelayed(!known.data) || !known.data;
  return (
    <SearchPage
      title={t('add')}
      placeholder={t('what_have')}
      query={query}
      onQueryChange={setQuery}
      onSubmit={known.data && taken ? () => void pick(taken, false) : undefined}
    >
      {similar && <IsSame {...similar} onRefuse={() => setSimilar(null)} onJoin={(kept) => join(similar, kept)} />}
      {isWaiting ? (
        <Pending query={known} what={t('products_not_loaded')} skeleton={<SkeletonRows start="tile" height="list" />} />
      ) : !isQueried && !added.length && !recent.length ? (
        <Empty symbol="home" text={t('add_first')} detail={t('add_first_detail')} />
      ) : (
        <FoundProducts
          query={read.name}
          added={isQueried ? [] : added.map(({ option }) => toFound(option))}
          found={(isQueried ? options : recent).map(toFound)}
          typed={read.created}
          onPick={(option) => void pick(option, option !== read.created)}
        />
      )}
    </SearchPage>
  );
}

type IsSameProps = Similar & { onRefuse: () => void; onJoin: (kept: ProductDTO) => () => void };

/** After writing a name that looks like a typo of another product. */
function IsSame({ added, other, onRefuse, onJoin }: IsSameProps) {
  const { t } = useTranslation(['home', 'products']);
  const attempt = useAttempt();
  const merge = useMergeProducts();
  const split = useSplitProduct();
  const isCombining = useRef(false);
  const combine = async () => {
    if (isCombining.current) return;
    isCombining.current = true;
    await attempt(async () => {
      const kept = await merge.mutateAsync({ id: other.id, otherId: added.id });
      const gone = kept.id === other.id ? added : other;
      const restore = onJoin(kept);
      showMessage({
        text: t('products:merge_done', { name: gone.name }),
        undo: async () => {
          await split.mutateAsync({ id: kept.id, name: gone.name });
          restore();
        },
      });
    });
    isCombining.current = false;
  };
  return (
    <Section title={t('same', { name: added.name, other: other.name })}>
      <Row name={t('same_yes')} tone="tint" onPress={() => void combine()} />
      <Row name={t('same_no')} tone="tint" onPress={onRefuse} />
    </Section>
  );
}
