import { useTranslation } from 'react-i18next';
import { AisleOrder } from '@/components/account/aisle-order';
import { Screen } from '@/components/ui/screen';

export default function AislesScreen() {
  const { t } = useTranslation('account');
  return (
    <Screen leave="back" title={t('aisle_order')}>
      {(scroll) => <AisleOrder scroll={scroll} />}
    </Screen>
  );
}
