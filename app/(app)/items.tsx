import { useRouter } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { FlatList } from 'react-native';
import { AisleTile } from '@/components/native/aisle-tile';
import { Page } from '@/components/native/page';
import { Row } from '@/components/native/row';
import { Placed, Section } from '@/components/native/section';
import { SkeletonRows } from '@/components/native/skeleton';
import { Empty, Pending } from '@/components/native/states';
import { shorten } from '@/components/list/shorten';
import { useOwnProducts, useProducts } from '@/data/products';
import { useDelayed } from '@/hooks/use-delayed';

/** Everything the household has ever bought or written in a recipe, also when it is not at home. */
export default function ProductsScreen() {
  const { t } = useTranslation(['products', 'common', 'list']);
  const router = useRouter();
  const [search, setSearch] = useState('');
  const query = useProducts();
  const products = useOwnProducts('');
  const found = useOwnProducts(search);
  const hasNothing = !!query.data && !products.length;
  const isWaiting = useDelayed(!query.data) || !query.data;
  const pending = <Pending query={query} what={t('all_not_loaded')} skeleton={<SkeletonRows count={8} start="tile" height="list" />} />;
  const row = ({ product: { id, name, aisle }, foundBy }: (typeof found)[number]) => (
    <Row
      key={id}
      name={name.trim()}
      query={search}
      detail={foundBy}
      leading={<AisleTile aisle={aisle} />}
      onPress={() => router.push({ pathname: '/product/[id]', params: { id } })}
    />
  );
  const results = isWaiting ? (
    pending
  ) : found.length ? (
    <Section>{found.map(row)}</Section>
  ) : (
    <Empty
      symbol="search"
      text={t('no_match_named', { name: shorten(search.trim()) })}
      action={{ label: t('common:clear'), onPress: () => setSearch('') }}
    />
  );
  return (
    <Page
      title={t('all')}
      search={
        hasNothing && !search
          ? undefined
          : { placeholder: t('search'), query: search, onChange: setSearch, results: !!search.trim() && results }
      }
    >
      {(scroll) => (
        <FlatList
          {...scroll}
          contentContainerStyle={[scroll.contentContainerStyle, { paddingTop: 12 }]}
          data={isWaiting ? [] : products}
          keyExtractor={({ product }) => String(product.id)}
          initialNumToRender={14}
          renderItem={({ item, index }) => (
            <Placed isFirst={index === 0} isLast={index === products.length - 1}>
              {row(item)}
            </Placed>
          )}
          ListEmptyComponent={
            isWaiting ? pending : <Empty symbol="product" text={t('none')} detail={t('list:products_detail')} />
          }
        />
      )}
    </Page>
  );
}
