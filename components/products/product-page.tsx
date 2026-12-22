import { useLocalSearchParams } from 'expo-router';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Page, type PageButton } from '@/components/native/page';
import { Empty, Pending } from '@/components/native/states';
import { useAttempt } from '@/components/products/use-changes';
import { useProduct, useRestoreProduct, type ProductDTO } from '@/data/products';

type Props = {
  title: string;
  /** The content says the title by itself. */
  isTitleInside?: boolean;
  buttons?: PageButton[];
  children: (product: ProductDTO) => ReactNode;
};

export const useProductId = () => Number(useLocalSearchParams<{ id: string }>().id);

/** A screen about one product, which may have been deleted in the meantime. */
export function ProductPage({ title, isTitleInside, buttons, children }: Props) {
  const { t } = useTranslation('products');
  const id = useProductId();
  const query = useProduct(id);
  const restore = useRestoreProduct();
  const attempt = useAttempt();
  const { data: product } = query;
  return (
    <Page title={title} isTitleInside={isTitleInside && !!product} buttons={product ? buttons : undefined}>
      {product === undefined && <Pending query={query} />}
      {product === null && (
        <Empty
          symbol="gone"
          text={t('gone')}
          action={{ label: t('bring_back'), onPress: () => void attempt(() => restore.mutateAsync(id)) }}
        />
      )}
      {product && children(product)}
    </Page>
  );
}
