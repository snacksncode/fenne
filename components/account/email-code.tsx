import { useEffect, useRef, useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { BusyRow } from '@/components/account/busy-row';
import { Refusal, useFields } from '@/components/account/fields';
import { Step, StepNote } from '@/components/account/step';
import { Row } from '@/components/native/row';
import { Section } from '@/components/native/section';
import { useOnce } from '@/components/native/use-once';
import { useRequestEmailCode } from '@/data/account';
import { useAttempt } from '@/components/products/use-changes';
import { ApiError } from '@/lib/errors';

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

/** As on the server. */
const CODE_LASTS = 10 * 60 * 1000;
const CODE_TRIES = 5;
/** Then the message may really have got lost, so another one can be asked for. */
const SEND_AGAIN_AFTER = 30_000;

const useAddress = (initial: string) => ({
  label: useTranslation('account').t('email'),
  initial,
  autoFocus: true,
  keyboardType: 'email-address' as const,
  autoComplete: 'email' as const,
  autoCapitalize: 'none' as const,
  autoCorrect: false,
  check: useAddressCheck(),
});

function useAddressCheck() {
  const { t } = useTranslation('errors');
  return (value: string) => (/^\S+@\S+$/.test(value) ? undefined : t('fields.email.invalid'));
}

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
  const attempt = useAttempt();
  // The server answers the same for a wrong and for an old code, so the phone remembers which one it is.
  const sent = useRef({ at: 0, tries: 0, isMaybeUsed: false });
  useEffect(() => {
    sent.current.at = Date.now();
  }, []);
  const fields = useFields({
    fields: {
      code: {
        label: t('code'),
        autoFocus: true,
        keyboardType: 'number-pad',
        autoComplete: 'one-time-code',
        maxLength: 6,
        check: (code) => (/^\d{6}$/.test(code) ? undefined : t('code_length')),
      },
    },
    send: async ({ code }) => {
      again.reset();
      const current = sent.current;
      try {
        await verify({ email, code });
      } catch (error) {
        // The answer may have been lost after the server had already used the code up.
        if (!(error instanceof ApiError)) current.isMaybeUsed = true;
        else if (error.errors.code) {
          current.tries++;
          const isOld = Date.now() - current.at >= CODE_LASTS;
          if (isOld || current.isMaybeUsed || current.tries > CODE_TRIES) throw new Refusal({ code: t('code_expired') });
        }
        throw error;
      }
    },
  });
  // Every new code turns off the one before, so a double touch must not send two.
  const sendAgain = useOnce(() =>
    attempt(async () => {
      await again.mutateAsync(email);
      sent.current = { at: Date.now(), tries: 0, isMaybeUsed: false };
      fields.clear('code');
    }, t('code_not_sent'))
  );
  const { isSuccess, reset } = again;
  useEffect(() => {
    if (!isSuccess) return;
    const timer = setTimeout(reset, SEND_AGAIN_AFTER);
    return () => clearTimeout(timer);
  }, [isSuccess, reset]);
  return (
    <>
      <StepNote>{t(isLogIn ? 'code_sent_log_in' : 'code_sent', { email })}</StepNote>
      <Step {...fields} label={t(isLogIn ? 'log_in' : 'add_email')} />
      <Section>
        {isSuccess ? (
          <Row name={t('code_sent_again')} isMuted />
        ) : (
          <BusyRow name={t('send_again')} isBusy={again.isPending} onPress={sendAgain} />
        )}
        <Row name={t('other_address')} onPress={onChangeAddress} />
      </Section>
    </>
  );
}
