import { useTranslation } from 'react-i18next';
import { ProductPage } from '@/components/products/product-page';
import { ProductSettings, SettingsSkeleton } from '@/components/products/settings';

export default function ProductSettingsScreen() {
  const { t } = useTranslation('products');
  return (
    <ProductPage title={t('settings')} above={1} skeleton={<SettingsSkeleton />}>
      {(product) => <ProductSettings product={product} />}
    </ProductPage>
  );
}
