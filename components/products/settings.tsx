import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { capitalize } from 'remeda';
import { Row } from '@/components/native/row';
import { Section } from '@/components/native/section';
import { SwitchRow } from '@/components/native/switch-row';
import { useAmounts } from '@/components/products/amounts';
import { useGoToKept } from '@/components/products/use-go-to-kept';
import { useAttempt, useSaveProduct } from '@/components/products/use-changes';
import {
  useDeleteProduct,
  useMergeProducts,
  useRestoreProduct,
  useSplitProduct,
  type ProductChanges,
  type ProductDTO,
} from '@/data/products';
import { useAisles } from '@/hooks/use-aisles';
import { showMessage } from '@/lib/message';
import { useSheets } from '@/lib/sheet-context';

const SLIDE_TIME = 500;
const SHELF_DAYS = [7, 14, 30, 60, 0];
const AS_AISLE = 'aisle';
const OTHER = 'other';

/** What is true about the product everywhere, unlike the amount to buy on the list. */
export function ProductSettings({ product }: { product: ProductDTO }) {
  const { t } = useTranslation(['products', 'common']);
  const router = useRouter();
  const { present } = useSheets();
  const { format, shelfTime } = useAmounts();
  const attempt = useAttempt();
  const { save, shown } = useSaveProduct(product);
  const aisles = useAisles();
  const split = useSplitProduct();
  const merge = useMergeProducts();
  const goToKept = useGoToKept();
  const remove = useDeleteProduct();
  const restore = useRestoreProduct();
  const { id, name, unit, pack_size, keep_days } = product;

  const otherNames = product.names.filter((other) => other !== name);

  const change = (changes: ProductChanges) => void attempt(() => save(changes));
  const chooseAisle = async () => {
    const options = aisles.map((aisle) => ({ value: aisle.id, label: aisle.name }));
    const aisle = await present('choice', { data: { title: t('aisle'), options, value: shown.aisle } });
    if (aisle) change({ aisle });
  };
  const chooseShelf = async () => {
    const days = keep_days === null || SHELF_DAYS.includes(keep_days) ? SHELF_DAYS : [keep_days, ...SHELF_DAYS];
    const chosen = await present('choice', {
      data: {
        title: t('shelf'),
        value: keep_days === null ? AS_AISLE : String(keep_days),
        options: [
          { value: AS_AISLE, label: t('shelf_as_aisle') },
          ...days.map((value) => ({ value: String(value), label: capitalize(shelfTime(value)) })),
          { value: OTHER, label: t('shelf_other') },
        ],
      },
    });
    if (chosen === OTHER) void present('product-shelf', { data: { product } });
    else if (chosen) change({ keep_days: chosen === AS_AISLE ? null : Number(chosen) });
  };
  const separate = (other: string) =>
    attempt(async () => {
      const [, separated] = await split.mutateAsync({ id, name: other });
      const joinAgain = async () => {
        const kept = await merge.mutateAsync({ id, otherId: separated.id });
        if (kept.id !== id) goToKept(kept.id, 1);
      };
      showMessage({ text: t('split_done', { name: other.trim() }), undo: joinAgain });
    });
  const removeProduct = () =>
    attempt(async () => {
      await remove.mutateAsync(id);
      // This screen and the product under it.
      router.dismiss(2);
      const message = { text: t('deleted', { name: name.trim() }), undo: () => restore.mutateAsync(id) };
      // The message belongs to the screen that slides in, whichever it is.
      setTimeout(() => showMessage(message), SLIDE_TIME);
    });

  return (
    <>
      <Section>
        <Row name={t('name')} value={name.trim()} isLink onPress={() => void present('product-name', { data: { product } })} />
        <Row
          name={t('aisle')}
          value={aisles.find((aisle) => aisle.id === shown.aisle)?.name}
          isLink
          onPress={() => void chooseAisle()}
        />
        <Row
          name={t('pack')}
          value={pack_size ? format(pack_size, unit) : undefined}
          isLink
          onPress={() => void present('product-pack', { data: { product } })}
        />
        <Row name={t('shelf')} value={shelfTime(shown.shelf_days)} isLink onPress={() => void chooseShelf()} />
        <Row
          name={t('conversions')}
          isLink
          onPress={() => router.push({ pathname: '/product/[id]/conversions', params: { id } })}
        />
      </Section>
      <Section>
        {unit !== 'szt.' && !pack_size && (
          <SwitchRow name={t('ask_pack')} value={shown.ask_pack} onChange={(ask_pack) => change({ ask_pack })} />
        )}
        <SwitchRow name={t('remind')} value={shown.remind} onChange={(remind) => change({ remind })} />
        <SwitchRow name={t('always_have')} value={shown.always_have} onChange={(always_have) => change({ always_have })} />
      </Section>
      <Section title={otherNames.length ? t('names') : undefined}>
        {otherNames.map((other) => (
          <Row
            key={other}
            name={other.trim()}
            action={t('split')}
            onPress={split.isPending ? undefined : () => void separate(other)}
          />
        ))}
        <Row
          name={t('merge')}
          tone="tint"
          onPress={() => router.push({ pathname: '/product/[id]/merge', params: { id } })}
        />
      </Section>
      <Section>
        <Row name={t('delete')} tone="destructive" onPress={remove.isPending ? undefined : () => void removeProduct()} />
      </Section>
    </>
  );
}
