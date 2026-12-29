import { useTranslation } from 'react-i18next';
import { ProductPage } from '@/components/products/product-page';
import { ProductSettings } from '@/components/products/settings';

export default function ProductSettingsScreen() {
  const { t } = useTranslation('products');
  return (
    <ProductPage title={t('settings')} screen="settings">
      {(product) => <ProductSettings product={product} />}
    </ProductPage>
  );
}
