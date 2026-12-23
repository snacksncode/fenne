import { useQueryClient } from '@tanstack/react-query';
import { useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { EmailCode } from '@/components/account/email-code';
import { useFields } from '@/components/account/fields';
import { formatJoinCode, useSayMoved } from '@/components/account/household';
import { Step, StepNote } from '@/components/account/step';
import { Sheet } from '@/components/native/sheet';
import { useSession } from '@/contexts/session';
import {
  meQuery,
  useAddEmail,
  useChangePassword,
  useFamily,
  useJoinFamily,
  useLogIn,
  useLogInWithCode,
  useMe,
  useStart,
  useUpdateMe,
  type HouseholdDTO,
} from '@/data/account';
import { ApiError } from '@/lib/errors';
import { useSheets } from '@/lib/sheet-context';

declare module '@/lib/sheet-context' {
  interface Sheets {
    'log-in': object;
    'start-with-code': object;
    name: object;
    email: object;
    password: object;
    'join-household': object;
  }
}

const joinCode = { autoFocus: true, autoCapitalize: 'characters', autoCorrect: false, autoComplete: 'off' } as const;

function LogInSheet() {
  const { t } = useTranslation(['account', 'errors']);
  const { hasExpired } = useSession();
  const withCode = useLogInWithCode();
  const withPassword = useLogIn();
  return (
    <Sheet title={t('logging_in')}>
      <EmailCode
        note={hasExpired && t('errors:session_expired')}
        verify={withCode.mutateAsync}
        logIn={withPassword.mutateAsync}
      />
    </Sheet>
  );
}

function StartWithCodeSheet() {
  const { t } = useTranslation('account');
  const start = useStart();
  const fields = useFields({
    fields: {
      join_code: { ...joinCode, label: t('household_code') },
      name: { label: t('your_name'), autoComplete: 'given-name' },
    },
    send: ({ name, join_code }) => start.mutateAsync({ name, join_code }),
  });
  return (
    <Sheet title={t('joining')}>
      <Step {...fields} label={t('join')} />
    </Sheet>
  );
}

function NameSheet() {
  const { t } = useTranslation('account');
  const { dismiss } = useSheets();
  const { data: me } = useMe();
  const { mutateAsync: update } = useUpdateMe();
  const { rows, submit, isSending, isFilled } = useFields({
    fields: {
      name: {
        label: t('your_name'),
        initial: me?.name === t('default_name') ? '' : me?.name,
        autoFocus: true,
        autoComplete: 'given-name',
      },
    },
    send: async ({ name }) => {
      await update({ name });
      void dismiss('name');
    },
  });
  return (
    <Sheet title={t('your_name')} save={{ label: t('save'), onPress: submit, isSaving: isSending, isDisabled: !isFilled }}>
      {rows}
    </Sheet>
  );
}

function EmailSheet() {
  const { t } = useTranslation('account');
  const { dismiss } = useSheets();
  const add = useAddEmail();
  const client = useQueryClient();
  const isAnswerLost = useRef(false);
  const verify = async (answer: { email: string; code: string }) => {
    try {
      await add.mutateAsync(answer);
    } catch (error) {
      if (!(error instanceof ApiError)) isAnswerLost.current = true;
      if (!(error instanceof ApiError) || !isAnswerLost.current) throw error;
      // The code may be refused only because the first try did add the address.
      const { email } = await client.fetchQuery({ ...meQuery, staleTime: 0, networkMode: 'always', retry: false });
      if (email !== answer.email.toLowerCase()) throw error;
    }
    void dismiss('email');
  };
  return (
    <Sheet title={t('email')}>
      <EmailCode verify={verify} />
    </Sheet>
  );
}

function PasswordSheet() {
  const { t } = useTranslation(['account', 'errors']);
  const { dismiss } = useSheets();
  const change = useChangePassword();
  const { rows, submit, isSending, isFilled } = useFields({
    fields: {
      current_password: { label: t('current_password'), autoFocus: true, secureTextEntry: true, autoComplete: 'current-password' },
      new_password: {
        label: t('new_password'),
        secureTextEntry: true,
        autoComplete: 'new-password',
        check: (password) => {
          if (password.length < 8) return t('errors:fields.new_password.invalid');
          // The server counts bytes, and "ą" has two.
          return new TextEncoder().encode(password).length > 72 ? t('password_too_long') : undefined;
        },
      },
    },
    send: async ({ current_password, new_password }) => {
      await change.mutateAsync({ current_password, new_password });
      void dismiss('password');
    },
  });
  return (
    <Sheet title={t('change_password')} save={{ label: t('save'), onPress: submit, isSaving: isSending, isDisabled: !isFilled }}>
      {rows}
    </Sheet>
  );
}

function JoinHouseholdSheet() {
  const { data: household } = useFamily();
  return household ? <JoinHousehold household={household} /> : null;
}

function JoinHousehold({ household }: { household: HouseholdDTO }) {
  const { t } = useTranslation('account');
  const join = useJoinFamily();
  const sayMoved = useSayMoved();
  // With a dash that does not break a line.
  const oldCode = formatJoinCode(household.join_code).replace('-', '\u2011');
  const fields = useFields({
    fields: { join_code: { ...joinCode, label: t('household_code') } },
    send: async ({ join_code }) => {
      await join.mutateAsync(join_code);
      sayMoved(t('joined'), household.join_code);
    },
  });
  return (
    <Sheet title={t('other_household')}>
      {/* Nothing here moves along, and without anybody left there only the code leads back. */}
      {household.members.length === 1 && <StepNote>{t('way_back', { code: oldCode })}</StepNote>}
      <Step {...fields} label={t('join')} />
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
};
