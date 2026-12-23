import { useRouter } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { AisleTile } from '@/components/native/aisle-tile';
import { Row } from '@/components/native/row';
import { SearchPage } from '@/components/native/search-page';
import { Section } from '@/components/native/section';
import { useProductId } from '@/components/products/product-page';
import { useAttempt } from '@/components/products/use-changes';
import { useMergeProducts, useOwnProducts, useSplitProduct } from '@/data/products';
import { showMessage } from '@/lib/message';

const MOST = 20;

/** Chooses the product that becomes a part of this one. */
export default function MergeScreen() {
  const { t } = useTranslation('products');
  const router = useRouter();
  const id = useProductId();
  const [query, setQuery] = useState('');
  const others = useOwnProducts(query).filter(({ product }) => product.id !== id);
  const attempt = useAttempt();
  const merge = useMergeProducts();
  const split = useSplitProduct();

  const combine = (other: { id: number; name: string }) =>
    attempt(async () => {
      await merge.mutateAsync({ id, otherId: other.id });
      router.back();
      showMessage({
        text: t('merge_done', { name: other.name.trim() }),
        undo: () => split.mutateAsync({ id, name: other.name }),
        path: `/product/${id}/settings`,
      });
    });
  // Without a query there is nothing to begin from in a long list by name.
  const isQueried = !!query.trim();
  return (
    <SearchPage title={t('merge')} placeholder={t('search')} query={query} onQueryChange={setQuery}>
      <Section>
        {isQueried && others.slice(0, MOST).map(({ product: other, foundBy }) => (
          <Row
            key={other.id}
            name={other.name.trim()}
            query={query}
            detail={foundBy}
            leading={<AisleTile aisle={other.aisle} />}
            onPress={merge.isPending ? undefined : () => void combine(other)}
          />
        ))}
        {isQueried && !others.length && <Row name={t('no_match')} isMuted />}
      </Section>
    </SearchPage>
  );
}
