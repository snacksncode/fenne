import { useTranslation } from 'react-i18next';
import { AccountButton } from '@/components/ui/account-button';
import { Screen } from '@/components/ui/screen';

export default function RecipesScreen() {
  const { t } = useTranslation();
  return (
    <Screen title={t('tabs.recipes')} right={<AccountButton />}>
      {null}
    </Screen>
  );
}
