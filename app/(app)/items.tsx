import { useRouter } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { FlatList } from 'react-native';
import { AisleTile } from '@/components/native/aisle-tile';
import { Page } from '@/components/native/page';
import { Row } from '@/components/native/row';
import { Placed, Section } from '@/components/native/section';
import { Empty, Pending } from '@/components/native/states';
import { useOwnProducts, useProducts } from '@/data/products';

/** Everything the household has ever bought or written in a recipe, also when it is not at home. */
export default function ProductsScreen() {
  const { t } = useTranslation('products');
  const router = useRouter();
  const [search, setSearch] = useState('');
  const query = useProducts();
  const products = useOwnProducts('');
  const found = useOwnProducts(search);
  const hasNothing = !!query.data && !products.length;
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
  const results = found.length ? <Section>{found.map(row)}</Section> : <Empty symbol="search" text={t('no_match')} />;
  return (
    <Page
      title={t('all')}
      search={
        hasNothing && !search
          ? undefined
          : { placeholder: t('search'), onChange: setSearch, results: !!search.trim() && results }
      }
    >
      {(scroll) => (
        <FlatList
          {...scroll}
          contentContainerStyle={[scroll.contentContainerStyle, { paddingTop: 12 }]}
          data={products}
          keyExtractor={({ product }) => String(product.id)}
          initialNumToRender={14}
          renderItem={({ item, index }) => (
            <Placed isFirst={index === 0} isLast={index === products.length - 1}>
              {row(item)}
            </Placed>
          )}
          ListEmptyComponent={
            query.data ? <Empty symbol="product" text={t('none')} /> : <Pending query={query} />
          }
        />
      )}
    </Page>
  );
}
