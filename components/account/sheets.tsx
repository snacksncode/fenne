import { type ReactNode, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { EmailSteps } from '@/components/account/email-steps';
import { HomeSteps } from '@/components/account/home-steps';
import { SheetForm } from '@/components/account/sheet-form';
import { useSayMoved } from '@/components/account/use-say-moved';
import { SheetFrame } from '@/components/ui/sheet';
import { useSession } from '@/hooks/use-session';
import {
  useAddEmail,
  useChangePassword,
  useFamily,
  useJoinFamily,
  useLogIn,
  useLogInWithCode,
  useMe,
  useSavedEmail,
  useStart,
  useUpdateMe,
} from '@/data/account';
import { ApiError } from '@/lib/errors';
import { type AccountSheet, closeSheets, sheetClosed } from '@/lib/sheets';

function LogIn() {
  const { t } = useTranslation(['account', 'errors']);
  const { hasExpired } = useSession();
  const withCode = useLogInWithCode();
  const withPassword = useLogIn();
  return (
    <EmailSteps
      action={t('log_in')}
      note={hasExpired ? t('errors:session_expired') : undefined}
      verify={withCode.mutateAsync}
      logIn={withPassword.mutateAsync}
    />
  );
}

function StartWithCode() {
  const start = useStart();
  return <HomeSteps hasName join={start.mutateAsync} />;
}

function JoinHousehold() {
  const { t } = useTranslation('account');
  const { data: household } = useFamily();
  const join = useJoinFamily();
  const sayMoved = useSayMoved();
  return (
    <HomeSteps
      join={async ({ join_code }) => {
        await join.mutateAsync(join_code);
        if (household) sayMoved(t('joined'), household.join_code);
      }}
    />
  );
}

function Email() {
  const { t } = useTranslation('account');
  const add = useAddEmail();
  const savedEmail = useSavedEmail();
  const isAnswerLost = useRef(false);
  const verify = async (answer: { email: string; code: string }) => {
    try {
      await add.mutateAsync(answer);
    } catch (error) {
      if (!(error instanceof ApiError)) isAnswerLost.current = true;
      if (!(error instanceof ApiError) || !isAnswerLost.current) throw error;
      // The code may be refused only because the first try did add the address.
      if ((await savedEmail()) !== answer.email.toLowerCase()) throw error;
    }
    void closeSheets();
  };
  return <EmailSteps action={t('save')} verify={verify} />;
}

/** Asked on the way to an invitation, or changed in the settings. */
function Name({ isInviting }: { isInviting?: boolean }) {
  const { t } = useTranslation('account');
  const { data: me } = useMe();
  const { mutateAsync: update } = useUpdateMe();
  return (
    <SheetForm
      title={t('your_name_question')}
      action={isInviting ? t('next') : undefined}
      fields={{
        name: {
          label: t('your_name'),
          initial: me?.name === t('default_name') ? '' : me?.name,
          autoCapitalize: 'words',
          autoComplete: 'given-name',
        },
      }}
      save={async ({ name }) => {
        await update({ name: name?.trim() });
        void closeSheets();
      }}
    />
  );
}

function Password() {
  const { t } = useTranslation(['account', 'errors']);
  const change = useChangePassword();
  return (
    <SheetForm
      title={t('change_password')}
      fields={{
        current_password: { label: t('current_password'), secureTextEntry: true, autoCapitalize: 'none', autoComplete: 'current-password' },
        new_password: {
          label: t('new_password'),
          secureTextEntry: true,
          autoCapitalize: 'none',
          autoComplete: 'new-password',
          check: (password) => {
            if (password.length < 8) return t('errors:fields.new_password.invalid');
            // The server counts bytes, and "ą" has two.
            return new TextEncoder().encode(password).length > 72 ? t('password_too_long') : undefined;
          },
        },
      }}
      save={async ({ current_password = '', new_password = '' }) => {
        await change.mutateAsync({ current_password, new_password });
        void closeSheets();
      }}
    />
  );
}

const Sheet = ({ name, children }: { name: AccountSheet; children: ReactNode }) => <SheetFrame name={name} onDidDismiss={() => sheetClosed(name)}>{children}</SheetFrame>;

/** Opened with `openSheet`. What is in a sheet is there only while it is open. */
export const AccountSheets = () => (
  <>
    <Sheet name="log-in"><LogIn /></Sheet>
    <Sheet name="start-with-code"><StartWithCode /></Sheet>
    <Sheet name="join-household"><JoinHousehold /></Sheet>
    <Sheet name="email"><Email /></Sheet>
    <Sheet name="password"><Password /></Sheet>
    <Sheet name="name"><Name /></Sheet>
    <Sheet name="name-to-invite"><Name isInviting /></Sheet>
  </>
);
