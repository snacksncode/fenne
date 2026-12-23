import { useTranslation } from 'react-i18next';
import { BusyRow, useWaitingRow } from '@/components/account/busy-row';
import { confirm } from '@/components/account/confirm';
import { Row } from '@/components/native/row';
import { Section } from '@/components/native/section';
import { Blank } from '@/components/products/blank';
import { useAttempt } from '@/components/products/use-changes';
import { useDeleteAccount, useFamily, useLogOut, type MeDTO } from '@/data/account';
import { SessionChangedError } from '@/lib/errors';
import { useSheets } from '@/lib/sheet-context';

/** Before `me` is known the rows are already in their places, without values. */
export function PersonDetails({ me, isWaiting }: { me?: MeDTO; isWaiting: boolean }) {
  const { t } = useTranslation('account');
  const { present } = useSheets();
  const open = (sheet: 'name' | 'email') => (me ? () => void present(sheet) : undefined);
  return (
    <Section>
      <Row name={t('your_name')} value={me?.name} trailing={isWaiting && <Blank />} isLink onPress={open('name')} />
      <Row
        name={t('email')}
        value={me && (me.email ?? t('no_email'))}
        trailing={isWaiting && <Blank width={120} />}
        isLink
        onPress={open('email')}
      />
      {me?.has_password && <Row name={t('change_password')} isLink onPress={() => void present('password')} />}
    </Section>
  );
}

/** Works also when nothing could be loaded. Only deleting has to know first what else would go. */
export function PersonExits({ me }: { me?: MeDTO }) {
  const { t } = useTranslation('account');
  const { present } = useSheets();
  const attempt = useAttempt();
  const household = useFamily();
  const waiting = useWaitingRow(household);
  const logOut = useLogOut();
  const deleteAccount = useDeleteAccount();
  const isLast = household.data?.members.length === 1;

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
          instead: me && { text: t('add_email'), onPress: () => void present('email') },
        });
  const askToDelete = () =>
    confirm(t, {
      title: t('delete_question'),
      text: t(isLast ? 'delete_last_long' : 'delete_long'),
      action: t(isLast ? 'delete_last' : 'delete_account'),
      onConfirm: () => void deleteNow(),
    });

  return (
    <>
      <Section>
        <BusyRow
          name={t('log_out')}
          isBusy={logOut.isPending}
          onPress={deleteAccount.isPending ? undefined : askToLogOut}
        />
      </Section>
      <Section>
        <BusyRow
          name={t('delete_account')}
          tone="destructive"
          onPress={logOut.isPending || !household.data ? undefined : askToDelete}
          {...waiting}
          isBusy={waiting.isBusy || deleteAccount.isPending}
        />
      </Section>
    </>
  );
}
