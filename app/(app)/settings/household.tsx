import { useTranslation } from 'react-i18next';
import { HouseholdSettings, InviteButton } from '@/components/account/household';
import { Page } from '@/components/native/page';
import { useFamily, useMe } from '@/data/account';

export default function HouseholdScreen() {
  const { t } = useTranslation('account');
  const { data: me } = useMe();
  const { data: household } = useFamily();
  return (
    <Page hasLargeTitle title={t('household')} footer={<InviteButton me={me} household={household} />}>
      <HouseholdSettings />
    </Page>
  );
}
