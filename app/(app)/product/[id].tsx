import { useLocalSearchParams } from 'expo-router';
import { PackageX } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { History } from '@/components/home/history';
import { Stock } from '@/components/home/stock';
import { ProductRecipes, WaitingMeals } from '@/components/products/product-meals';
import { ProductSettings } from '@/components/products/settings';
import { useAttempt } from '@/components/products/use-changes';
import { Screen } from '@/components/ui/screen';
import { Empty, Pending } from '@/components/ui/states';
import { useHome } from '@/data/home';
import { useProduct, useRestoreProduct } from '@/data/products';

/** The only view of a product. Everything that shows a product leads here. */
export default function ProductScreen() {
  const { t } = useTranslation('products');
  const id = Number(useLocalSearchParams<{ id: string }>().id);
  const query = useProduct(id);
  const home = useHome();
  const restore = useRestoreProduct();
  const attempt = useAttempt();
  const { data: product } = query;
  const item = home.data?.find((other) => other.product.id === id);

  return (
    <Screen leave="back" title={product?.name ?? t('product')}>
      {product === undefined && <Pending query={query} />}
      {product === null && (
        <Empty
          icon={PackageX}
          text={t('gone')}
          action={{ label: t('bring_back'), onPress: () => void attempt(() => restore.mutateAsync(id)) }}
        />
      )}
      {product && (
        <>
          {home.data ? <Stock product={product} item={item} /> : <Pending query={home} />}
          <WaitingMeals productId={id} item={item} />
          <History productId={id} />
          <ProductRecipes productId={id} />
          <ProductSettings product={product} />
        </>
      )}
    </Screen>
  );
}
