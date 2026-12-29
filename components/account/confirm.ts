import type { TFunction } from 'i18next';
import { type Answer, ask } from '@/lib/ask';

type Question = {
  title: string;
  text: string;
  action: string;
  onConfirm: () => void;
  isSafe?: boolean;
  instead?: Omit<Answer, 'kind'>;
};

export const confirm = (t: TFunction<'account'>, { title, text, action, onConfirm, isSafe, instead }: Question) =>
  ask(title, text, [
    ...(instead ? [{ ...instead, kind: 'main' as const }] : []),
    { text: t('cancel'), kind: 'cancel' },
    { text: action, kind: isSafe ? 'main' : 'destructive', onPress: onConfirm },
  ]);
