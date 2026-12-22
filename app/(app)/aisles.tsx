import { useTranslation } from 'react-i18next';
import { AisleOrder } from '@/components/account/aisle-order';
import { Page } from '@/components/native/page';

export default function AislesScreen() {
  const { t } = useTranslation('account');
  return <Page title={t('aisle_order')}>{(scroll) => <AisleOrder scroll={scroll} />}</Page>;
}
