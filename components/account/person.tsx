import { ChevronRight } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import { confirm } from '@/components/account/confirm';
import { Button } from '@/components/ui/button';
import { Icon } from '@/components/ui/icon';
import { ListRow } from '@/components/ui/list-row';
import { useDeleteAccount, useLogOut, type HouseholdDTO, type MeDTO } from '@/data/account';
import { showError } from '@/lib/message';
import { useSheets } from '@/lib/sheet-context';

const chevron = <Icon of={ChevronRight} size={20} color="outline" />;

export function PersonSettings({ me }: { me: MeDTO }) {
  const { t } = useTranslation('account');
  const { present } = useSheets();
  return (
    <View>
      <ListRow isInSheet name={t('your_name')} detail={me.name} trailing={chevron} onPress={() => void present('name')} />
      <ListRow
        isInSheet
        name={t('your_email')}
        detail={me.email ?? t('no_email')}
        trailing={chevron}
        onPress={() => void present('email')}
      />
      {me.has_password && (
        <ListRow isInSheet name={t('change_password')} trailing={chevron} onPress={() => void present('password')} />
      )}
    </View>
  );
}

/** Both ways to leave the account, with a warning about what will be lost. */
export function LeaveAccount({ me, household }: { me: MeDTO; household: HouseholdDTO }) {
  const { t } = useTranslation('account');
  const { present } = useSheets();
  const logOut = useLogOut();
  const deleteAccount = useDeleteAccount();
  const isLast = household.members.length === 1;

  const askToLogOut = () =>
    me.email
      ? logOut.mutate()
      : confirm(t, {
          title: t('log_out_question'),
          text: t('log_out_long'),
          action: t('log_out_anyway'),
          onConfirm: () => logOut.mutate(),
          instead: { text: t('add_email'), onPress: () => void present('email') },
        });
  const askToDelete = () =>
    confirm(t, {
      title: t('delete_question'),
      text: t(isLast ? 'delete_last_long' : 'delete_long'),
      action: t(isLast ? 'delete_last' : 'delete_account'),
      onConfirm: () =>
        deleteAccount.mutate(undefined, { onError: (error) => showError(error, t) }),
    });

  return (
    <View style={{ gap: 8 }}>
      <Button variant="secondary" title={t('log_out')} isLoading={logOut.isPending} onPress={askToLogOut} />
      <Button variant="link" title={t('delete_account')} isLoading={deleteAccount.isPending} onPress={askToDelete} />
    </View>
  );
}
