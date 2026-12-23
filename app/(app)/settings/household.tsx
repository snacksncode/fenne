import { useTranslation } from 'react-i18next';
import { HouseholdSettings, InviteButton } from '@/components/account/household';
import { Page } from '@/components/native/page';
import { Pending } from '@/components/native/states';
import { useFamily, useMe } from '@/data/account';

export default function HouseholdScreen() {
  const { t } = useTranslation('account');
  const me = useMe();
  const household = useFamily();
  return (
    <Page
      hasLargeTitle
      title={t('household')}
      footer={me.data && household.data && <InviteButton me={me.data} household={household.data} />}
    >
      {me.data && household.data ? (
        <HouseholdSettings me={me.data} household={household.data} />
      ) : (
        <Pending query={me.data ? household : me} />
      )}
    </Page>
  );
}
