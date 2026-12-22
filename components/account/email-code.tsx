import { useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { useFields } from '@/components/account/fields';
import { Step, StepNote } from '@/components/account/step';
import { Row } from '@/components/native/row';
import { Section } from '@/components/native/section';
import { useRequestEmailCode } from '@/data/account';
import { showError } from '@/lib/message';

type Props = {
  verify: (answer: { email: string; code: string }) => Promise<unknown>;
  /** Above the address. */
  note?: ReactNode;
  /** Adds the other way in, for people who have a password from V1. */
  logIn?: (credentials: { email: string; password: string }) => Promise<unknown>;
};

/** The address first and then the code sent to it. */
export function EmailCode({ verify, logIn, note }: Props) {
  const [email, setEmail] = useState('');
  const [step, setStep] = useState<'address' | 'password' | 'code'>('address');
  if (step === 'code') return <Code email={email} verify={verify} isLogIn={!!logIn} onChangeAddress={() => setStep('address')} />;

  const goWith = (next: 'address' | 'password' | 'code') => (address: string) => {
    setEmail(address);
    setStep(next);
  };
  return (
    <>
      {note && <StepNote>{note}</StepNote>}
      {step === 'password' ? (
        <Password initial={email} logIn={logIn!} onUseCode={goWith('address')} />
      ) : (
        <Address initial={email} onSent={goWith('code')} onUsePassword={logIn && goWith('password')} />
      )}
    </>
  );
}

const useAddress = (initial: string) => ({
  label: useTranslation('account').t('email'),
  initial,
  autoFocus: true,
  keyboardType: 'email-address' as const,
  autoComplete: 'email' as const,
  autoCapitalize: 'none' as const,
  autoCorrect: false,
  isValid: (value: string) => /^\S+@\S+$/.test(value),
});

type AddressProps = { initial: string; onSent: (address: string) => void; onUsePassword?: (address: string) => void };

function Address({ initial, onSent, onUsePassword }: AddressProps) {
  const { t } = useTranslation('account');
  const request = useRequestEmailCode();
  const fields = useFields({
    fields: { email: useAddress(initial) },
    send: async ({ email }) => {
      const address = email.trim();
      await request.mutateAsync(address);
      onSent(address);
    },
  });
  const other = onUsePassword && { label: t('use_password'), onPress: () => onUsePassword(fields.valueOf('email')) };
  return <Step {...fields} label={t('send_code')} other={other} />;
}

type PasswordProps = { initial: string; logIn: NonNullable<Props['logIn']>; onUseCode: (address: string) => void };

function Password({ initial, logIn, onUseCode }: PasswordProps) {
  const { t } = useTranslation('account');
  const address = useAddress(initial);
  const fields = useFields({
    fields: {
      email: { ...address, autoFocus: !initial },
      password: {
        label: t('password'),
        autoFocus: !!initial,
        secureTextEntry: true,
        autoComplete: 'current-password',
        autoCapitalize: 'none',
      },
    },
    send: ({ email, password }) => logIn({ email: email.trim(), password }),
  });
  return <Step {...fields} label={t('log_in')} other={{ label: t('use_code'), onPress: () => onUseCode(fields.valueOf('email')) }} />;
}

type CodeProps = Pick<Props, 'verify'> & { email: string; isLogIn: boolean; onChangeAddress: () => void };

function Code({ email, verify, isLogIn, onChangeAddress }: CodeProps) {
  const { t } = useTranslation('account');
  const again = useRequestEmailCode();
  const fields = useFields({
    fields: {
      code: {
        label: t('code'),
        autoFocus: true,
        keyboardType: 'number-pad',
        autoComplete: 'one-time-code',
        maxLength: 6,
        isValid: (code) => /^\d{6}$/.test(code),
      },
    },
    send: ({ code }) => {
      again.reset();
      return verify({ email, code });
    },
  });
  const sendAgain = () => again.mutate(email, { onError: (error) => showError(error, t) });
  return (
    <>
      <StepNote>{t(isLogIn ? 'code_sent_log_in' : 'code_sent', { email })}</StepNote>
      <Step {...fields} label={t(isLogIn ? 'log_in' : 'add_email')} />
      <Section>
        {again.isSuccess ? (
          <Row name={t('code_sent_again')} isMuted />
        ) : (
          <Row name={t('send_again')} tone="tint" onPress={sendAgain} />
        )}
        <Row name={t('other_address')} tone="tint" onPress={onChangeAddress} />
      </Section>
    </>
  );
}
