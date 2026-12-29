import { AtSign, KeyRound, LogOut, Trash2, UserRound } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { confirm } from '@/components/account/confirm';
import { hasFailed, useWaitingRow } from '@/components/account/waiting';
import { Pending } from '@/components/native/states';
import { Page } from '@/components/ui/page';
import { Card, Row } from '@/components/ui/rows';
import { GROUP_SPACE } from '@/constants/design';
import { useDeleteAccount, useFamily, useLogOut, useMe } from '@/data/account';
import { useAttempt } from '@/hooks/use-attempt';
import { useColors } from '@/hooks/use-styles';
import { SessionChangedError } from '@/lib/errors';
import { openSheet } from '@/lib/sheets';

/** Leaving works also when nothing could be loaded. Only deleting has to know first what else would go. */
export default function AccountScreen() {
  const { t } = useTranslation('account');
  const c = useColors();
  const attempt = useAttempt();
  const query = useMe();
  const me = query.data;
  const waitingMe = useWaitingRow(query);
  const household = useFamily();
  const waitingHome = useWaitingRow(household);
  const logOut = useLogOut();
  const deleteAccount = useDeleteAccount();
  const isLast = household.data?.members.length === 1;
  const open = (sheet: 'name' | 'email' | 'password') => me && (() => void openSheet(sheet));

  // Not `mutate` with callbacks, which would say nothing after leaving this screen.
  const deleteNow = () =>
    attempt(async () => {
      try {
        await deleteAccount.mutateAsync();
      } catch (error) {
        // Already signed out, so it is the sign-in screen that says why.
        if (!(error instanceof SessionChangedError)) throw error;
      }
    }, t('not_deleted'));
  const askToLogOut = () =>
    me?.email
      ? logOut.mutate()
      : confirm(t, {
          title: t(me ? 'log_out_question' : 'log_out_unknown'),
          text: t(me ? 'log_out_long' : 'log_out_unknown_long'),
          action: t(me ? 'log_out_anyway' : 'log_out'),
          onConfirm: () => logOut.mutate(),
          instead: me && { text: t('add_email'), onPress: () => void openSheet('email') },
        });
  const askToDelete = () =>
    confirm(t, {
      title: t('delete_question'),
      text: t(isLast ? 'delete_last_long' : 'delete_long'),
      action: t(isLast ? 'delete_last' : 'delete_account'),
      onConfirm: () => void deleteNow(),
    });

  return (
    <Page title={t('account')} contentStyle={{ gap: GROUP_SPACE }}>
      {hasFailed(query) ? (
        <Pending isSmall query={query} what={t('account_not_loaded')} />
      ) : (
        <Card>
          <Row name={t('your_name')} value={me?.name} Icon={UserRound} iconColor={c.accentIcon} leads="open" onPress={open('name')} {...waitingMe} />
          <Row name={t('email')} value={me && (me.email ?? t('no_email'))} Icon={AtSign} iconColor={c.accentIcon} leads="open" onPress={open('email')} {...waitingMe} />
          {me?.has_password && <Row name={t('change_password')} Icon={KeyRound} iconColor={c.accentIcon} leads="open" onPress={open('password')} />}
        </Card>
      )}
      <Card>
        <Row name={t('log_out')} Icon={LogOut} isBusy={logOut.isPending} onPress={deleteAccount.isPending ? undefined : askToLogOut} />
      </Card>
      <Card>
        <Row
          name={t('delete_account')}
          Icon={Trash2}
          iconColor={c.danger}
          textColor={c.danger}
          onPress={logOut.isPending || !household.data ? undefined : askToDelete}
          {...waitingHome}
          isBusy={waitingHome.isBusy || deleteAccount.isPending}
        />
      </Card>
    </Page>
  );
}
