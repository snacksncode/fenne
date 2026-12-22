import { useRouter } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { FlatList } from 'react-native';
import { AisleTile } from '@/components/native/aisle-tile';
import { Page } from '@/components/native/page';
import { Row } from '@/components/native/row';
import { Placed } from '@/components/native/section';
import { Empty, Pending } from '@/components/native/states';
import { useOwnProducts, useProducts } from '@/data/products';

/** Everything the household has ever bought or written in a recipe, also when it is not at home. */
export default function ProductsScreen() {
  const { t } = useTranslation('products');
  const router = useRouter();
  const [search, setSearch] = useState('');
  const query = useProducts();
  const products = useOwnProducts(search);
  return (
    <Page title={t('all')} search={{ placeholder: t('search'), onChange: setSearch }}>
      {(scroll) => (
        <FlatList
          {...scroll}
          contentContainerStyle={[scroll.contentContainerStyle, { paddingTop: 12 }]}
          data={products}
          keyExtractor={({ id }) => String(id)}
          initialNumToRender={14}
          renderItem={({ item: { id, name, aisle }, index }) => (
            <Placed isFirst={index === 0} isLast={index === products.length - 1}>
              <Row
                name={name.trim()}
                query={search}
                leading={<AisleTile aisle={aisle} />}
                onPress={() => router.push({ pathname: '/product/[id]', params: { id } })}
              />
            </Placed>
          )}
          ListEmptyComponent={
            query.data ? <Empty symbol="product" text={search.trim() ? t('no_match') : t('none')} /> : <Pending query={query} />
          }
        />
      )}
    </Page>
  );
}
