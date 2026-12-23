import { useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { uniqueBy } from 'remeda';
import { Row } from '@/components/native/row';
import { SearchPage } from '@/components/native/search-page';
import { Section } from '@/components/native/section';
import { useAmounts } from '@/components/products/amounts';
import { FoundProducts } from '@/components/products/found-products';
import { useAttempt } from '@/components/products/use-changes';
import { useAddStock, useHome, useUndoMovement } from '@/data/home';
import {
  useCreateProduct,
  useMergeProducts,
  useProducts,
  useProductSearch,
  useSplitProduct,
  type ProductDTO,
  type ProductOption,
} from '@/data/products';
import { showMessage } from '@/lib/message';

type Similar = { added: ProductDTO; other: ProductDTO };

/** Things that were not bought. One tap adds a pack or a piece, or "some" when the pack is unknown. */
export function AddStock() {
  const { t } = useTranslation('home');
  const [query, setQuery] = useState('');
  const { options, foundBy, typed, isNew } = useProductSearch(query);
  const { data: products = [] } = useProducts();
  const { data: items = [] } = useHome();
  const { describe } = useAmounts();
  const attempt = useAttempt();
  const create = useCreateProduct();
  const add = useAddStock();
  const undo = useUndoMovement();
  /** What got here with its entry, so that a second tap takes it back. The newest first. */
  const [added, setAdded] = useState<{ option: ProductOption; entry: number }[]>([]);
  const [similar, setSimilar] = useState<Similar | null>(null);
  /** Names that are being saved. A quick second tap comes before the screen is drawn again. */
  const saving = useRef(new Set<string>());

  const pick = async (option: ProductOption) => {
    if (saving.current.has(option.name)) return;
    saving.current.add(option.name);
    await attempt(() => change(option));
    saving.current.delete(option.name);
  };
  const change = async (option: ProductOption) => {
    const earlier = added.find((other) => other.option.name === option.name);
    if (earlier) {
      await undo.mutateAsync({ id: earlier.entry, undone: true });
      return setAdded((others) => others.filter((other) => other.option.name !== option.name));
    }
    const created = option.id === null ? await create.mutateAsync(option.name) : null;
    const product = created?.product ?? { ...option, id: option.id! };
    const amount = product.pack_size ?? (product.unit === 'szt.' ? 1 : null);
    const entry = await add.mutateAsync({ product_id: product.id, ...(amount && { amount, unit: product.unit }) });
    setAdded((others) => [{ option: { ...option, id: product.id }, entry: entry.id }, ...others]);
    setQuery('');

    const other = products.find((known) => known.id === created?.similarId);
    setSimilar(created && other ? { added: created.product, other } : null);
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

  const toFound = (option: ProductOption) => {
    const item = items.find(({ product }) => product.id === option.id);
    return {
      option,
      isPicked: added.some((other) => other.option.name === option.name),
      foundBy: foundBy.get(option),
      value: item?.fresh ? describe(item.fresh, item.product) : undefined,
    };
  };
  const isQueried = !!query.trim();
  const recent = options.filter(({ name }) => !added.some(({ option }) => option.name === name));
  return (
    <SearchPage
      title={t('add')}
      placeholder={t('what_have')}
      query={query}
      onQueryChange={setQuery}
      onSubmit={typed && !added.some(({ option }) => option.name === typed.name) ? () => void pick(typed) : undefined}
    >
      {similar && <IsSame {...similar} onRefuse={() => setSimilar(null)} onJoin={(kept) => join(similar, kept)} />}
      <FoundProducts
        query={query}
        added={isQueried ? [] : added.map(({ option }) => toFound(option))}
        found={(isQueried ? options : recent).map(toFound)}
        typed={isNew ? typed : null}
        onPick={(option) => void pick(option)}
      />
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
  const combine = () =>
    attempt(async () => {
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
  return (
    <Section title={t('same', { name: added.name, other: other.name })}>
      <Row name={t('same_yes')} tone="tint" onPress={() => void combine()} />
      <Row name={t('same_no')} tone="tint" onPress={onRefuse} />
    </Section>
  );
}
