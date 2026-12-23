import { useNavigation, useRouter } from 'expo-router';
import { useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ActivityIndicator } from 'react-native';
import { AisleTile } from '@/components/native/aisle-tile';
import { Row } from '@/components/native/row';
import { SearchPage } from '@/components/native/search-page';
import { Section } from '@/components/native/section';
import { SkeletonRows } from '@/components/native/skeleton';
import { Pending } from '@/components/native/states';
import { useProductId } from '@/components/products/product-page';
import { useGoToKept } from '@/components/products/use-go-to-kept';
import { useAttempt } from '@/components/products/use-changes';
import {
  useMergeProducts,
  useOwnProducts,
  useProduct,
  useProducts,
  useSplitProduct,
  type ProductDTO,
} from '@/data/products';
import { useDelayed } from '@/hooks/use-delayed';
import { showMessage } from '@/lib/message';

const MOST = 20;

/** Chooses the product that becomes a part of this one. */
export default function MergeScreen() {
  const { t } = useTranslation(['products', 'common']);
  const router = useRouter();
  const navigation = useNavigation();
  const id = useProductId();
  const product = useProduct(id);
  const goToKept = useGoToKept();
  const [query, setQuery] = useState('');
  const products = useProducts();
  const isWaiting = useDelayed(!products.data) || !products.data;
  const others = useOwnProducts(query).filter(({ product }) => product.id !== id);
  const attempt = useAttempt();
  const merge = useMergeProducts();
  const split = useSplitProduct();

  // A quick second touch comes before the rows are turned off.
  const isRunning = useRef(false);
  const combine = async (other: ProductDTO) => {
    if (isRunning.current) return;
    isRunning.current = true;
    await attempt(async () => {
      // Its name, which is not here any more once the products are read again.
      const name = product.data?.name ?? '';
      const kept = await merge.mutateAsync({ id, otherId: other.id });
      const isSame = kept.id === id;
      const gone = isSame ? other.name : name;
      // The person may have closed this screen in the meantime.
      const isHere = navigation.isFocused();
      if (isHere && isSame) router.back();
      else if (isHere) goToKept(kept.id, 2);
      showMessage({
        text: t('merge_done', { name: gone.trim() }),
        undo: () => split.mutateAsync({ id: kept.id, name: gone }),
        path: !isHere ? undefined : isSame ? `/product/${id}/settings` : `/product/${kept.id}`,
      });
    }, t('not_merged'));
    isRunning.current = false;
  };
  // Without a query there is nothing to begin from in a long list by name.
  const isQueried = !!query.trim();
  return (
    <SearchPage title={t('merge')} placeholder={t('search')} query={query} onQueryChange={setQuery}>
      {isQueried && isWaiting && (
        <Pending query={products} what={t('all_not_loaded')} skeleton={<SkeletonRows start="tile" height="list" />} />
      )}
      <Section>
        {isQueried && !isWaiting && others.slice(0, MOST).map(({ product: other, foundBy }) => (
          <Row
            key={other.id}
            name={other.name.trim()}
            query={query}
            detail={foundBy}
            leading={<AisleTile aisle={other.aisle} />}
            trailing={merge.isPending && merge.variables.otherId === other.id && <ActivityIndicator />}
            onPress={merge.isPending ? undefined : () => void combine(other)}
          />
        ))}
        {isQueried && !isWaiting && !others.length && (
          <Row name={t('no_match_named', { name: query.trim() })} isMuted action={t('common:clear')} onPress={() => setQuery('')} />
        )}
      </Section>
    </SearchPage>
  );
}
