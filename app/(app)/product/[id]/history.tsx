import { useTranslation } from 'react-i18next';
import { ProductHistory } from '@/components/products/history';
import { ProductPage } from '@/components/products/product-page';

export default function ProductHistoryScreen() {
  const { t } = useTranslation('home');
  return (
    <ProductPage title={t('history')} screen="history">
      {(product) => <ProductHistory key={product.id} product={product} />}
    </ProductPage>
  );
}
