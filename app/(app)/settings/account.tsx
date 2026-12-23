import { useTranslation } from 'react-i18next';
import { hasFailed } from '@/components/account/busy-row';
import { PersonDetails, PersonExits } from '@/components/account/person';
import { Page } from '@/components/native/page';
import { Pending } from '@/components/native/states';
import { useMe } from '@/data/account';
import { useDelayed } from '@/hooks/use-delayed';

export default function AccountScreen() {
  const { t } = useTranslation('account');
  const me = useMe();
  const isLate = useDelayed(!me.data);
  return (
    <Page hasLargeTitle title={t('account')}>
      {hasFailed(me) ? (
        <Pending isSmall query={me} what={t('account_not_loaded')} />
      ) : (
        <PersonDetails me={me.data} isWaiting={isLate} />
      )}
      <PersonExits me={me.data} />
    </Page>
  );
}
