import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import { Form } from '@/components/account/form';
import { Button } from '@/components/ui/button';
import { Text } from '@/components/ui/text';
import { useRequestEmailCode } from '@/data/account';
import { hideMessage, showError, showMessage } from '@/lib/message';

type Props = {
  verify: (answer: { email: string; code: string }) => Promise<unknown>;
  /** Adds the other way in, for people who have a password from V1. */
  logIn?: (credentials: { email: string; password: string }) => Promise<unknown>;
};

/** The address first and then the code sent to it. */
export function EmailCode({ verify, logIn }: Props) {
  const { t } = useTranslation('account');
  const request = useRequestEmailCode();
  const [sentTo, setSentTo] = useState<string>();
  const [email, setEmail] = useState('');
  const [hasPassword, setHasPassword] = useState(false);

  if (sentTo) {
    const sendAgain = () =>
      request.mutate(sentTo, {
        onSuccess: () => showMessage({ text: t('code_sent_again') }),
        onError: (error) => showError(error, t),
      });
    const changeAddress = () => {
      hideMessage();
      setSentTo(undefined);
    };
    return (
      <>
        <Text style={{ paddingBottom: 14 }}>{t(logIn ? 'code_sent_log_in' : 'code_sent', { email: sentTo })}</Text>
        <Form
          key="code"
          fields={{
            code: {
              label: t('code'),
              autoFocus: true,
              keyboardType: 'number-pad',
              autoComplete: 'one-time-code',
              maxLength: 6,
              isValid: (code) => /^\d{6}$/.test(code),
            },
          }}
          submit={t(logIn ? 'log_in' : 'add_email')}
          send={({ code }) => verify({ email: sentTo, code })}
        />
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', columnGap: 16, paddingTop: 6 }}>
          <Button variant="link" title={t('send_again')} isLoading={request.isPending} onPress={sendAgain} />
          <Button variant="link" title={t('other_address')} onPress={changeAddress} />
        </View>
      </>
    );
  }

  const address = {
    label: t('email'),
    initial: email,
    autoFocus: true,
    keyboardType: 'email-address',
    autoComplete: 'email',
    autoCapitalize: 'none',
    autoCorrect: false,
    isValid: (value: string) => /^\S+@\S+$/.test(value),
  } as const;
  const password = {
    label: t('password'),
    autoFocus: true,
    secureTextEntry: true,
    autoComplete: 'current-password',
    autoCapitalize: 'none',
  } as const;
  const sendCode = async (address: string) => {
    await request.mutateAsync(address);
    setEmail(address);
    setSentTo(address);
  };
  return (
    <>
      <Form
        key="address"
        fields={hasPassword ? { email: address, password } : { email: address }}
        submit={t(hasPassword ? 'log_in' : 'send_code')}
        send={({ email, password }) => (hasPassword ? logIn!({ email, password }) : sendCode(email.trim()))}
      />
      {logIn && (
        <Button
          variant="link"
          title={t(hasPassword ? 'use_code' : 'use_password')}
          onPress={() => setHasPassword(!hasPassword)}
          style={{ marginTop: 6 }}
        />
      )}
    </>
  );
}
