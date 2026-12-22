import { useTranslation } from 'react-i18next';
import { confirm } from '@/components/account/confirm';
import { Row } from '@/components/native/row';
import { Section } from '@/components/native/section';
import { useDeleteAccount, useLogOut, type HouseholdDTO, type MeDTO } from '@/data/account';
import { showError } from '@/lib/message';
import { useSheets } from '@/lib/sheet-context';

export function PersonSettings({ me, household }: { me: MeDTO; household: HouseholdDTO }) {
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
      onConfirm: () => deleteAccount.mutate(undefined, { onError: (error) => showError(error, t) }),
    });

  return (
    <>
      <Section>
        <Row name={t('your_name')} value={me.name} isLink onPress={() => void present('name')} />
        <Row name={t('email')} value={me.email ?? t('no_email')} isLink onPress={() => void present('email')} />
        {me.has_password && <Row name={t('change_password')} isLink onPress={() => void present('password')} />}
      </Section>
      <Section>
        <Row name={t('log_out')} tone="tint" onPress={askToLogOut} />
      </Section>
      <Section>
        <Row name={t('delete_account')} tone="destructive" onPress={askToDelete} />
      </Section>
    </>
  );
}
