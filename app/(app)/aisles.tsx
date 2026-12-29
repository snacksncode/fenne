import { useTranslation } from 'react-i18next';
import { AisleOrder } from '@/components/account/aisle-order';
import { Pending } from '@/components/native/states';
import { Page } from '@/components/ui/page';
import { useFamily } from '@/data/account';
import { useCatalog } from '@/data/products';

/** Without the household it would be the usual order, and moving one aisle would save it over the real one. */
export default function AislesScreen() {
  const { t } = useTranslation('account');
  const catalog = useCatalog();
  const household = useFamily();
  if (catalog.data && household.data) return <AisleOrder saved={household.data.aisle_order} />;
  return (
    <Page title={t('aisle_order')}>
      <Pending query={catalog.data ? household : catalog} what={t('aisles_not_loaded')} />
    </Page>
  );
}
