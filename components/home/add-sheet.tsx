import { useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import { ProductSearch } from '@/components/product-search/product-search';
import { useAmounts } from '@/components/products/amounts';
import { useAttempt } from '@/components/products/use-changes';
import { Button } from '@/components/ui/button';
import { Sheet } from '@/components/ui/sheet';
import { Text } from '@/components/ui/text';
import { radius } from '@/constants/layout';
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
import { createStyles } from '@/hooks/use-styles';
import { showMessage } from '@/lib/message';

type Similar = { added: ProductDTO; other: ProductDTO };

/** Things that were not bought. One tap adds a pack or a piece, or "some" when the pack is unknown. */
export function AddStockSheet() {
  const { t } = useTranslation('home');
  const [query, setQuery] = useState('');
  const { options, typed, isNew } = useProductSearch(query);
  const { data: products = [] } = useProducts();
  const { data: items = [] } = useHome();
  const { describe } = useAmounts();
  const attempt = useAttempt();
  const create = useCreateProduct();
  const add = useAddStock();
  const undo = useUndoMovement();
  /** The entry that each name got here, so that a second tap takes it back. */
  const [added, setAdded] = useState<Record<string, number>>({});
  const [similar, setSimilar] = useState<Similar | null>(null);
  /** Names that are being saved. A quick second tap comes before the sheet is drawn again. */
  const saving = useRef(new Set<string>());

  const takeBack = async (name: string, id: number) => {
    await undo.mutateAsync({ id, undone: true });
    setAdded(({ [name]: _, ...others }) => others);
  };
  const pick = async (option: ProductOption) => {
    if (saving.current.has(option.name)) return;
    saving.current.add(option.name);
    await addOption(option);
    saving.current.delete(option.name);
  };
  const addOption = ({ id, name, unit, pack_size }: ProductOption) =>
    attempt(async () => {
      if (added[name]) return takeBack(name, added[name]);

      const created = id === null ? await create.mutateAsync(name) : null;
      const product = created?.product ?? { id: id!, unit, pack_size };
      const amount = product.pack_size ?? (product.unit === 'szt.' ? 1 : null);
      const entry = await add.mutateAsync({ product_id: product.id, ...(amount && { amount, unit: product.unit }) });
      setAdded((others) => ({ ...others, [name]: entry.id }));
      setQuery('');

      const other = products.find((known) => known.id === created?.similarId);
      setSimilar(created && other ? { added: created.product, other } : null);

      const before = items.find((item) => item.product.id === product.id)?.fresh ?? 0;
      showMessage({
        text: amount
          ? t('added_total', { name, amount: describe(before + amount, product) })
          : t('added_done', { name }),
        undo: () => takeBack(name, entry.id),
      });
    });

  return (
    <Sheet title={t('what_have')} isTall>
      {similar && <IsSame {...similar} onAnswer={() => setSimilar(null)} />}
      <ProductSearch
        query={query}
        onQueryChange={setQuery}
        placeholder={t('example')}
        products={options.map(({ name, aisle }) => ({ key: name, name, aisle }))}
        picked={Object.keys(added)}
        onPick={({ key }) => void pick(options.find(({ name }) => name === key)!)}
        onSubmit={typed && !added[typed.name] ? () => void pick(typed) : undefined}
        onCreate={isNew ? () => void pick(typed!) : undefined}
      />
    </Sheet>
  );
}

/** After writing a name that looks like a typo of another product. */
function IsSame({ added, other, onAnswer }: Similar & { onAnswer: () => void }) {
  const { t } = useTranslation(['home', 'products']);
  const styles = useStyles();
  const attempt = useAttempt();
  const merge = useMergeProducts();
  const split = useSplitProduct();
  const combine = () =>
    attempt(async () => {
      await merge.mutateAsync({ id: other.id, otherId: added.id });
      onAnswer();
      showMessage({
        text: t('products:merge_done', { name: other.name }),
        undo: () => split.mutateAsync({ id: other.id, name: added.name }),
      });
    });
  return (
    <View style={styles.question}>
      <Text variant="strong">{t('same', { name: added.name, other: other.name })}</Text>
      <View style={styles.answers}>
        <Button variant="secondary" title={t('same_yes')} onPress={() => void combine()} style={styles.answer} />
        <Button variant="secondary" title={t('same_no')} onPress={onAnswer} style={styles.answer} />
      </View>
    </View>
  );
}

const useStyles = createStyles((colors) => ({
  question: {
    gap: 12,
    padding: 16,
    marginBottom: 12,
    borderRadius: radius.card,
    borderCurve: 'continuous',
    backgroundColor: colors.card,
  },
  answers: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  answer: { flexGrow: 1 },
}));
