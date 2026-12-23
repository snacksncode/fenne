import { useTranslation } from 'react-i18next';
import { PersonSettings } from '@/components/account/person';
import { Page } from '@/components/native/page';
import { Pending } from '@/components/native/states';
import { useFamily, useMe } from '@/data/account';

export default function AccountScreen() {
  const { t } = useTranslation('account');
  const me = useMe();
  const household = useFamily();
  return (
    <Page hasLargeTitle title={t('account')}>
      {me.data && household.data ? (
        <PersonSettings me={me.data} household={household.data} />
      ) : (
        <Pending query={me.data ? household : me} />
      )}
    </Page>
  );
}
