import { useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useSharedValue } from 'react-native-reanimated';
import { explain, type Refusal } from '@/components/account/refusal';
import { shakeHead } from '@/constants/motion';
import { useReconnect } from '@/hooks/use-reconnect';
import { haptics } from '@/lib/haptics';

export function useSteps<Name extends string>(first: Name, note?: string) {
  const { t } = useTranslation('errors');
  const [{ step, isBack }, setStep] = useState({ step: first, isBack: false });
  const [text, setText] = useState('');
  const [refusal, setRefusal] = useState<Refusal | undefined>(note ? { text: note, fields: {} } : undefined);
  const [isSending, setIsSending] = useState(false);
  const isLocked = useRef(false);
  const shake = useSharedValue(0);
  useReconnect(() => {
    if (refusal?.isUnreached) setRefusal(undefined);
  });

  const turn = (to: Name, written = '', isBack = false) => {
    isLocked.current = false;
    setStep({ step: to, isBack });
    setText(written);
    setRefusal(undefined);
    setIsSending(false);
  };
  const refuse = (why: Refusal) => {
    setRefusal(why);
    haptics.refuse();
    shake.set(shakeHead());
  };
  const run = async (send: () => Promise<unknown>, onDone?: () => void, describe?: (error: Error) => Refusal) => {
    if (isLocked.current) return;
    isLocked.current = true;
    setIsSending(true);
    setRefusal(undefined);
    try {
      await send();
    } catch (error) {
      isLocked.current = false;
      setIsSending(false);
      return refuse(describe ? describe(error as Error) : explain(error as Error, t));
    }
    onDone?.();
  };

  return {
    step,
    isBack,
    text,
    refusal,
    isSending,
    shake,
    write: (written: string) => {
      if (isLocked.current) return false;
      setText(written);
      setRefusal(undefined);
      return true;
    },
    turn,
    goTo: (to: Name) => {
      if (!isLocked.current) turn(to);
    },
    goBack: (to: Name, written: string) => {
      if (!isLocked.current) turn(to, written, true);
    },
    refuse,
    run,
  };
}
