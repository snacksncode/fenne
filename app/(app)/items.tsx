import { useRouter } from 'expo-router';
import { Package, Search } from 'lucide-react-native';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { FlatList, View } from 'react-native';
import { useStockWords } from '@/components/home/use-stock-words';
import { aisleIcon } from '@/components/ui/aisle';
import { Icon } from '@/components/ui/icon';
import { ListRow } from '@/components/ui/list-row';
import { LargeTitle, Screen } from '@/components/ui/screen';
import { Empty, Pending } from '@/components/ui/states';
import { TextField } from '@/components/ui/text-field';
import { GUTTER } from '@/constants/layout';
import { useHome } from '@/data/home';
import { useOwnProducts, useProducts } from '@/data/products';
import { useAisles } from '@/hooks/use-aisles';
import { createStyles } from '@/hooks/use-styles';

/** Everything the household has ever bought or written in a recipe, also when it is not at home. */
export default function ProductsScreen() {
  const { t } = useTranslation('products');
  const styles = useStyles();
  const router = useRouter();
  const [search, setSearch] = useState('');
  const query = useProducts();
  const products = useOwnProducts(search);
  const aisles = new Map(useAisles().map(({ id, name }) => [id, name]));
  const { data: items = [] } = useHome();
  const atHome = new Map(items.map((item) => [item.product.id, item]));
  const { age, amount } = useStockWords();

  return (
    <Screen leave="back" title={t('all')}>
      {(scroll) => (
        <FlatList
          {...scroll}
          data={products}
          keyExtractor={({ id }) => String(id)}
          initialNumToRender={14}
          keyboardDismissMode="on-drag"
          ListHeaderComponent={
            <>
              <LargeTitle>{t('all')}</LargeTitle>
              <View style={styles.search}>
                <TextField
                  icon={Search}
                  accessibilityLabel={t('search')}
                  placeholder={t('search')}
                  value={search}
                  onChangeText={setSearch}
                  autoCorrect={false}
                  clearButtonMode="while-editing"
                  returnKeyType="search"
                />
              </View>
            </>
          }
          renderItem={({ item: { id, name, aisle } }) => {
            const item = atHome.get(id);
            const words = item && amount(item, item.fresh === 0 ? 'frozen' : 'fresh');
            return (
              <ListRow
                name={name}
                detail={aisles.get(aisle)}
                leading={<Icon of={aisleIcon(aisle)} color="textMuted" />}
                amount={words || undefined}
                amountDetail={item && !words ? age(item) : undefined}
                onPress={() => router.push({ pathname: '/product/[id]', params: { id } })}
              />
            );
          }}
          ListEmptyComponent={
            query.data ? <Empty icon={Package} text={search.trim() ? t('no_match') : t('none')} /> : <Pending query={query} />
          }
        />
      )}
    </Screen>
  );
}

const useStyles = createStyles(() => ({ search: { paddingHorizontal: GUTTER, paddingBottom: 8 } }));
