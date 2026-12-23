import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import { Stock } from '@/components/home/stock';
import { useStockActions } from '@/components/home/use-stock-actions';
import { Button } from '@/components/native/button';
import { AisleTile } from '@/components/native/aisle-tile';
import type { PageButton } from '@/components/native/page';
import { Row } from '@/components/native/row';
import { INSET, Section } from '@/components/native/section';
import { Pending } from '@/components/native/states';
import { Text } from '@/components/native/text';
import { Blank } from '@/components/products/blank';
import { ProductPage, useProductId } from '@/components/products/product-page';
import { UsedIn } from '@/components/products/used-in';
import { WaitingMeals } from '@/components/products/waiting-meals';
import { useHome, type HomeItemDTO } from '@/data/home';
import { useProduct, type ProductDTO } from '@/data/products';
import { useDelayed } from '@/hooks/use-delayed';
import { useLargeText } from '@/hooks/use-large-text';
import { createStyles } from '@/hooks/use-styles';

/** The only view of a product. Everything that shows a product leads here. */
export default function ProductScreen() {
  const { t } = useTranslation(['products', 'home', 'common']);
  const styles = useStyles();
  const router = useRouter();
  const id = useProductId();
  const isLargeText = useLargeText();
  const home = useHome();
  const isHomeHeld = useDelayed(!home.data);
  const { data: product } = useProduct(id);
  const item = home.data?.find((other) => other.product.id === id);
  const move = useMoveItems(product, item);
  const further = (
    <Section>
      <Row name={t('settings')} isLink onPress={() => router.push({ pathname: '/product/[id]/settings', params: { id } })} />
      <Row name={t('home:history')} isLink onPress={() => router.push({ pathname: '/product/[id]/history', params: { id } })} />
    </Section>
  );
  return (
    <ProductPage
      title={product?.name.trim() ?? t('product')}
      isTitleInside
      buttons={move.length ? [{ label: t('common:more'), symbol: 'more', items: move }] : undefined}
      skeleton={
        <>
          <View style={styles.header}>
            <Blank width={64} height={64} />
            <View style={styles.blankName}>
              <Blank width={180} height={20} />
            </View>
          </View>
          <StockSkeleton />
          {further}
        </>
      }
    >
      {({ name, aisle, ...rest }) => (
        <>
          <View accessible accessibilityRole="header" accessibilityLabel={name.trim()} style={styles.header}>
            <AisleTile aisle={aisle} size={64} />
            <Text variant="title" numberOfLines={isLargeText ? undefined : 2} style={styles.name}>
              {name.trim()}
            </Text>
          </View>
          {home.data && !isHomeHeld ? (
            <Stock product={{ name, aisle, ...rest }} item={item} />
          ) : (
            <Pending isSmall query={home} what={t('stock_not_loaded')} skeleton={<StockSkeleton />} />
          )}
          {home.data && <WaitingMeals productId={id} item={item} />}
          {further}
          {/* Last, because salt is in every one of them. */}
          <UsedIn productId={id} />
        </>
      )}
    </ProductPage>
  );
}

/** As high as `Stock`. Only what is true now is not known yet. */
function StockSkeleton() {
  const { t } = useTranslation(['home', 'common']);
  const styles = useStyles();
  const isLargeText = useLargeText();
  return (
    <View accessible accessibilityRole="progressbar" accessibilityLabel={t('common:loading')}>
      <View style={styles.blankAmount}>
        <Blank width={96} height={32} />
      </View>
      <View style={styles.answers}>
        {(['have', 'not_have'] as const).map((answer) => (
          <Button key={answer} isDisabled title={t(answer)} onPress={() => {}} style={[styles.answer, isLargeText && styles.wide]} />
        ))}
      </View>
    </View>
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
  // The line of the title, the number and the answers in `Stock`.
  blankName: { height: 34, justifyContent: 'center' },
  blankAmount: { height: 88, paddingTop: 20, paddingBottom: 4, alignItems: 'center', justifyContent: 'center' },
  answers: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, paddingTop: 12, paddingHorizontal: INSET },
  answer: { flexGrow: 1, flexBasis: 130 },
  wide: { flexBasis: '100%' },
}));
