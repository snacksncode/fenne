import { ArrowRight, Check } from 'lucide-react-native';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { isWhole } from '@/components/account/codes';
import { Step } from '@/components/account/steps';
import { useSteps } from '@/components/account/use-steps';

type Props = {
  /** For somebody new, because the others in the household will see the name. */
  hasName?: boolean;
  join: (answer: { name: string; join_code: string }) => Promise<unknown>;
};

/** The code of a household. */
export function HomeSteps({ hasName, join }: Props) {
  const { t } = useTranslation('account');
  const state = useSteps<'name' | 'code'>(hasName ? 'name' : 'code');
  const { step, text, isSending } = state;
  const [name, setName] = useState('');

  if (step === 'name') {
    const submit = () => {
      if (!text.trim()) return;
      setName(text.trim());
      state.goTo('code');
    };
    return (
      <Step
        state={state}
        title={t('your_name_question')}
        field={{ autoCapitalize: 'words', autoComplete: 'given-name', textContentType: 'givenName', onSubmitEditing: submit }}
        button={{ text: t('next'), Icon: ArrowRight, isOff: !text.trim(), onPress: submit }}
      />
    );
  }
  const check = (code: string) => void state.run(() => join({ name, join_code: code }));
  return (
    <Step
      state={state}
      title={t('household_code')}
      field={{ code: 'home', onWhole: check }}
      button={{ text: t('join'), Icon: Check, isOff: !isWhole('home', text), isBusy: isSending, onPress: () => check(text) }}
    />
  );
}
