import { useRouter } from 'expo-router';
import { House, Search } from 'lucide-react-native';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import { StockRow } from '@/components/home/stock-row';
import { Button } from '@/components/ui/button';
import { Sheet } from '@/components/ui/sheet';
import { Empty } from '@/components/ui/states';
import { TextField } from '@/components/ui/text-field';
import { useHome } from '@/data/home';
import { useOwnProducts } from '@/data/products';
import { createStyles } from '@/hooks/use-styles';
import { useSheets } from '@/lib/sheet-context';

const MOST = 20;

export function HomeSearchSheet() {
  const { t } = useTranslation(['home', 'common', 'products']);
  const styles = useStyles();
  const router = useRouter();
  const { dismiss } = useSheets();
  const [query, setQuery] = useState('');
  const { data: items = [] } = useHome();
  const found = useOwnProducts(query)
    .flatMap(({ id }) => items.find(({ product }) => product.id === id) ?? [])
    .slice(0, MOST);

  // The product opens on the screen, so that leaving it leads back there.
  const leaveTo = async (open: () => void) => {
    await dismiss('home-search');
    open();
  };
  return (
    <Sheet title={t('common:tabs.home')} isTall>
      <TextField
        icon={Search}
        accessibilityLabel={t('search')}
        placeholder={t('search')}
        value={query}
        onChangeText={setQuery}
        autoFocus
        autoCorrect={false}
        clearButtonMode="while-editing"
        returnKeyType="done"
        style={styles.field}
      />
      {found.map((item) => (
        <StockRow
          key={item.product.id}
          isInSheet
          item={item}
          part={item.fresh === 0 ? 'frozen' : 'fresh'}
          onPress={() =>
            void leaveTo(() => router.push({ pathname: '/product/[id]', params: { id: item.product.id } }))
          }
        />
      ))}
      {!found.length && <Empty icon={House} text={t('no_match')} />}
      <View style={styles.all}>
        <Button variant="link" title={t('products:all')} onPress={() => void leaveTo(() => router.push('/items'))} />
      </View>
    </Sheet>
  );
}

const useStyles = createStyles(() => ({
  field: { marginTop: 2, marginBottom: 8 },
  all: { alignItems: 'center', paddingVertical: 12 },
}));
