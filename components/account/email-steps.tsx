import { Check, LogIn, Send } from 'lucide-react-native';
import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { isWhole } from '@/components/account/codes';
import { Step } from '@/components/account/steps';
import { explain, type Refusal } from '@/components/account/refusal';
import { useSteps } from '@/components/account/use-steps';
import { useRequestEmailCode } from '@/data/account';
import { ApiError } from '@/lib/errors';

type Props = {
  verify: (answer: { email: string; code: string }) => Promise<unknown>;
  /** What the last button does. */
  action: string;
  /** Said before anything is written. */
  note?: string;
  /** Adds the other way in, for people who have a password from V1. */
  logIn?: (credentials: { email: string; password: string }) => Promise<unknown>;
};

/** As on the server. */
const CODE_LASTS = 10 * 60 * 1000;
const CODE_TRIES = 5;
/** Then the message may really have got lost, so another one can be asked for. */
const SEND_AGAIN_AFTER = 30_000;
const isAddress = (text: string) => /^\S+@\S+\.\S+$/.test(text);

/** The address first and then the code sent to it. */
export function EmailSteps({ verify, action, note, logIn }: Props) {
  const { t } = useTranslation(['account', 'errors']);
  const state = useSteps<'address' | 'password' | 'code'>('address', note);
  const { step, text, isSending } = state;
  const [email, setEmail] = useState('');
  const { mutateAsync: request, isPending: isAsking } = useRequestEmailCode();
  // The server answers the same for a wrong and for an old code, so the phone remembers which one it is.
  const sent = useRef({ at: 0, tries: 0, isMaybeUsed: false });
  const [isSentAgain, setIsSentAgain] = useState(false);
  useEffect(() => {
    if (!isSentAgain) return;
    const timer = setTimeout(() => setIsSentAgain(false), SEND_AGAIN_AFTER);
    return () => clearTimeout(timer);
  }, [isSentAgain]);

  const readAddress = () => {
    const address = text.trim();
    if (isAddress(address)) return address;
    state.refuse({ text: t('errors:fields.email.invalid'), fields: {} });
  };
  // Every new code turns off the one before, so a double touch must not send two.
  const send = (to: string, isAgain = false) =>
    void state.run(
      () => request(to),
      () => {
        sent.current = { at: Date.now(), tries: 0, isMaybeUsed: false };
        setEmail(to);
        setIsSentAgain(isAgain);
        state.turn('code');
      },
      (error) => {
        const why = explain(error, t);
        return isAgain ? { ...why, text: `${t('code_not_sent')} ${why.text}` } : why;
      }
    );

  const describeCode = (error: Error): Refusal => {
    const current = sent.current;
    // The answer may have been lost after the server had already used the code up.
    if (!(error instanceof ApiError)) current.isMaybeUsed = true;
    else if (error.errors.code) {
      current.tries++;
      const isOld = Date.now() - current.at >= CODE_LASTS;
      if (isOld || current.isMaybeUsed || current.tries > CODE_TRIES) return { text: t('code_expired'), fields: { code: t('code_expired') } };
    }
    return explain(error, t);
  };
  const check = (code: string) => void state.run(() => verify({ email, code }), undefined, describeCode);
  const address = { text: email, onChange: () => state.goBack('address', email) };

  if (step === 'address') {
    const submit = () => {
      const to = readAddress();
      if (to) send(to);
    };
    const usePassword = () => {
      const to = readAddress();
      if (!to) return;
      setEmail(to);
      state.goTo('password');
    };
    return (
      <Step
        state={state}
        title={t('your_email')}
        button={{ text: t('send_code'), Icon: Send, isOff: !isAddress(text.trim()), isBusy: isSending, onPress: submit }}
        other={logIn && { text: t('use_password'), onPress: usePassword }}
        field={{
          autoCapitalize: 'none',
          autoComplete: 'email',
          keyboardType: 'email-address',
          onSubmitEditing: submit,
          placeholder: 'ola@example.com',
          textContentType: 'emailAddress',
        }}
      />
    );
  }

  if (step === 'password') {
    const submit = () => {
      if (text) void state.run(() => logIn!({ email, password: text }));
    };
    return (
      <Step
        state={state}
        title={t('password')}
        address={address}
        button={{ text: t('log_in'), Icon: LogIn, isOff: !text, isBusy: isSending && !isAsking, onPress: submit }}
        other={{ text: t('use_code'), isBusy: isAsking, onPress: () => send(email) }}
        field={{
          autoCapitalize: 'none',
          autoComplete: 'current-password',
          onSubmitEditing: submit,
          secureTextEntry: true,
          textContentType: 'password',
        }}
      />
    );
  }

  return (
    <Step
      state={state}
      title={t('code')}
      address={address}
      button={{ text: action, Icon: Check, isOff: !isWhole('email', text), isBusy: isSending && !isAsking, onPress: () => check(text) }}
      other={isSentAgain ? { text: t('code_sent_again') } : { text: t('send_again'), isBusy: isAsking, onPress: () => send(email, true) }}
      field={{ code: 'email', onWhole: check }}
    />
  );
}
