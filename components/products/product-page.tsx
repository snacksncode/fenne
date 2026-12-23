import { useIsFocused, useLocalSearchParams } from 'expo-router';
import { useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Page, type PageButton } from '@/components/native/page';
import { Empty, Pending } from '@/components/native/states';
import { useAttempt } from '@/components/products/use-changes';
import { useGoToKept } from '@/components/products/use-go-to-kept';
import {
  useIsProductChanging,
  useKeptProduct,
  useProduct,
  useRestoreProduct,
  type ProductDTO,
} from '@/data/products';
import { useDelayed } from '@/hooks/use-delayed';

type Props = {
  title: string;
  /** The content says the title by itself. */
  isTitleInside?: boolean;
  buttons?: PageButton[];
  /** In the place of the content, while it is being fetched. */
  skeleton: ReactNode;
  /** How many screens lie between this one and the product's own one, with this one counted. */
  above?: number;
  children: (product: ProductDTO) => ReactNode;
};

export const useProductId = () => Number(useLocalSearchParams<{ id: string }>().id);

/** A screen about one product, which may have been deleted in the meantime. */
export function ProductPage({ title, isTitleInside, buttons, skeleton, above = 0, children }: Props) {
  const { t } = useTranslation('products');
  const id = useProductId();
  const query = useProduct(id);
  const { data: current } = query;
  const [last, setLast] = useState(current);
  if (current && current !== last) setLast(current);
  // Deleted or merged from here, so this screen is about to be left and must not change on the way.
  const isLeaving = [useIsProductChanging(), !useIsFocused()].some(Boolean);
  const product = current === null && isLeaving ? last : current;
  const isHeld = useDelayed(product === undefined);
  return (
    <Page title={title} isTitleInside={isTitleInside && !!product} buttons={product ? buttons : undefined}>
      {product === null ? (
        <Gone id={id} above={above} />
      ) : !product || isHeld ? (
        <Pending query={query} what={t('not_loaded')} skeleton={skeleton} />
      ) : (
        children(product)
      )}
    </Page>
  );
}

/** Deleted, so it can come back, or merged into another product, which then has everything it had. */
function Gone({ id, above }: { id: number; above: number }) {
  const { t } = useTranslation('products');
  const query = useKeptProduct(id);
  const restore = useRestoreProduct();
  const attempt = useAttempt();
  const goToKept = useGoToKept();
  const { data: kept } = query;
  if (kept === undefined) return <Pending query={query} what={t('not_loaded')} />;
  return kept ? (
    <Empty
      symbol="product"
      isQuiet
      text={t('merge_done', { name: kept.name.trim() })}
      action={{ label: t('open_kept'), onPress: () => goToKept(kept.id, above) }}
    />
  ) : (
    <Empty
      symbol="product"
      isQuiet
      text={t('gone')}
      action={{
        label: t('bring_back'),
        onPress: () => {
          if (!restore.isPending) void attempt(() => restore.mutateAsync(id), t('not_restored'));
        },
      }}
    />
  );
}
