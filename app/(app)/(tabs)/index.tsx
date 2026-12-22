import { useTranslation } from 'react-i18next';
import { AccountButton } from '@/components/ui/account-button';
import { Screen } from '@/components/ui/screen';

export default function MenuScreen() {
  const { t } = useTranslation();
  return (
    <Screen title={t('tabs.menu')} right={<AccountButton />}>
      {null}
    </Screen>
  );
}
