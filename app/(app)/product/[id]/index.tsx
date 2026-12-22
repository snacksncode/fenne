import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import { Stock } from '@/components/home/stock';
import { useStockActions } from '@/components/home/use-stock-actions';
import { AisleTile } from '@/components/native/aisle-tile';
import type { PageButton } from '@/components/native/page';
import { Row } from '@/components/native/row';
import { INSET, Section } from '@/components/native/section';
import { Pending } from '@/components/native/states';
import { Text } from '@/components/native/text';
import { ProductPage, useProductId } from '@/components/products/product-page';
import { WaitingMeals } from '@/components/products/waiting-meals';
import { useHome, type HomeItemDTO } from '@/data/home';
import { useProduct, type ProductDTO } from '@/data/products';
import { createStyles } from '@/hooks/use-styles';

/** The only view of a product. Everything that shows a product leads here. */
export default function ProductScreen() {
  const { t } = useTranslation(['products', 'home', 'common']);
  const styles = useStyles();
  const router = useRouter();
  const id = useProductId();
  const home = useHome();
  const { data: product } = useProduct(id);
  const item = home.data?.find((other) => other.product.id === id);
  const move = useMoveItems(product, item);
  return (
    <ProductPage
      title={product?.name.trim() ?? t('product')}
      isTitleInside
      buttons={move.length ? [{ label: t('common:more'), symbol: 'more', items: move }] : undefined}
    >
      {({ name, aisle, ...rest }) => (
        <>
          <View accessible accessibilityRole="header" accessibilityLabel={name.trim()} style={styles.header}>
            <AisleTile aisle={aisle} size={64} />
            <Text variant="title" style={styles.name}>
              {name.trim()}
            </Text>
          </View>
          {home.data ? <Stock product={{ name, aisle, ...rest }} item={item} /> : <Pending query={home} />}
          <WaitingMeals productId={id} item={item} />
          <Section>
            <Row name={t('settings')} isLink onPress={() => router.push({ pathname: '/product/[id]/settings', params: { id } })} />
            <Row name={t('home:history')} isLink onPress={() => router.push({ pathname: '/product/[id]/history', params: { id } })} />
          </Section>
        </>
      )}
    </ProductPage>
  );
}

const NOBODY = { id: 0, name: '', unit: 'szt.', pack_size: null } as const;

/** Into the freezer and out of it, for the parts that there are. */
function useMoveItems(product: ProductDTO | null | undefined, item: HomeItemDTO | undefined): PageButton['items'] & object {
  const { t } = useTranslation('home');
  const fresh = useStockActions(product ?? NOBODY, item, 'fresh');
  const frozen = useStockActions(product ?? NOBODY, item, 'frozen');
  if (!product || !item) return [];
  return [
    ...(item.fresh !== 0 ? [{ label: t('freeze'), symbol: 'freeze' as const, onPress: fresh.move }] : []),
    ...(item.frozen !== 0 ? [{ label: t('unfreeze'), symbol: 'unfreeze' as const, onPress: frozen.move }] : []),
  ];
}

const useStyles = createStyles(() => ({
  header: { alignItems: 'center', gap: 12, paddingTop: 4, paddingHorizontal: INSET * 2 },
  name: { textAlign: 'center' },
}));
