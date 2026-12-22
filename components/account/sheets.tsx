import { useTranslation } from 'react-i18next';
import { EmailCode } from '@/components/account/email-code';
import { Form } from '@/components/account/form';
import { formatJoinCode, useSayMoved } from '@/components/account/household';
import { ReminderTimeSheet } from '@/components/account/reminder-time';
import { SettingRow } from '@/components/ui/setting-row';
import { Sheet } from '@/components/ui/sheet';
import { Text } from '@/components/ui/text';
import { useSession } from '@/contexts/session';
import {
  useAddEmail,
  useChangePassword,
  useFamily,
  useJoinFamily,
  useLogIn,
  useLogInWithCode,
  useMe,
  useStart,
  useUpdateMe,
} from '@/data/account';
import { showMessage } from '@/lib/message';
import { useSheets } from '@/lib/sheet-context';

declare module '@/lib/sheet-context' {
  interface Sheets {
    'log-in': object;
    'start-with-code': object;
    name: object;
    email: object;
    password: object;
    'join-household': object;
    'reminder-time': object;
  }
}

const joinCode = { autoCapitalize: 'characters', autoCorrect: false, autoComplete: 'off' } as const;

function LogInSheet() {
  const { t } = useTranslation(['account', 'errors']);
  const { hasExpired } = useSession();
  const withCode = useLogInWithCode();
  const withPassword = useLogIn();
  return (
    <Sheet title={t('have_account')}>
      {hasExpired && <Text style={{ paddingBottom: 14 }}>{t('errors:session_expired')}</Text>}
      <EmailCode verify={withCode.mutateAsync} logIn={withPassword.mutateAsync} />
    </Sheet>
  );
}

function StartWithCodeSheet() {
  const { t } = useTranslation('account');
  const start = useStart();
  return (
    <Sheet title={t('have_code')}>
      <Form
        fields={{
          join_code: { ...joinCode, label: t('household_code'), autoFocus: true },
          name: { label: t('your_name'), autoComplete: 'given-name' },
        }}
        submit={t('join')}
        send={({ name, join_code }) => start.mutateAsync({ name, join_code })}
      />
    </Sheet>
  );
}

function NameSheet() {
  const { t } = useTranslation('account');
  const { dismiss } = useSheets();
  const { data: me } = useMe();
  const { mutateAsync: update } = useUpdateMe();
  const previous = me?.name === t('default_name') ? '' : me?.name;
  return (
    <Sheet title={t('your_name')}>
      <Form
        fields={{ name: { accessibilityLabel: t('your_name'), initial: previous, autoFocus: true, autoComplete: 'given-name' } }}
        submit={t('save')}
        send={async ({ name }) => {
          await update({ name });
          void dismiss('name');
          showMessage({ text: t('name_saved'), undo: () => update({ name: me!.name }) });
        }}
      />
    </Sheet>
  );
}

function EmailSheet() {
  const { t } = useTranslation('account');
  const { dismiss } = useSheets();
  const add = useAddEmail();
  return (
    <Sheet title={t('your_email')}>
      <EmailCode
        verify={async (answer) => {
          await add.mutateAsync(answer);
          void dismiss('email');
          showMessage({ text: t('email_added') });
        }}
      />
    </Sheet>
  );
}

function PasswordSheet() {
  const { t } = useTranslation('account');
  const { dismiss } = useSheets();
  const change = useChangePassword();
  return (
    <Sheet title={t('change_password')}>
      <Form
        fields={{
          current_password: { label: t('current_password'), autoFocus: true, secureTextEntry: true, autoComplete: 'current-password' },
          new_password: {
            label: t('new_password'),
            secureTextEntry: true,
            autoComplete: 'new-password',
            isValid: (password) => password.length >= 8,
          },
        }}
        submit={t('save')}
        send={async ({ current_password, new_password }) => {
          await change.mutateAsync({ current_password, new_password });
          void dismiss('password');
          showMessage({ text: t('password_changed') });
        }}
      />
    </Sheet>
  );
}

function JoinHouseholdSheet() {
  const { t } = useTranslation('account');
  const { data: household } = useFamily();
  const join = useJoinFamily();
  const sayMoved = useSayMoved();
  if (!household) return null;
  return (
    <Sheet title={t('other_household')}>
      <SettingRow label={t('this_household')}>
        <Text selectable>{formatJoinCode(household.join_code)}</Text>
      </SettingRow>
      <Form
        fields={{ join_code: { ...joinCode, label: t('household_code'), autoFocus: true } }}
        submit={t('join')}
        send={async ({ join_code }) => {
          await join.mutateAsync(join_code);
          sayMoved(t('joined'), household.join_code);
        }}
      />
    </Sheet>
  );
}

export const accountSheets = {
  'log-in': LogInSheet,
  'start-with-code': StartWithCodeSheet,
  name: NameSheet,
  email: EmailSheet,
  password: PasswordSheet,
  'join-household': JoinHouseholdSheet,
  'reminder-time': ReminderTimeSheet,
};
