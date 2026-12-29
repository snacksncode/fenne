import type { TFunction } from 'i18next';
import { type Answer, ask } from '@/lib/ask';

type Question = {
  title: string;
  text: string;
  /** What will happen. */
  action: string;
  onConfirm: () => void;
  /** It takes nothing away. */
  isSafe?: boolean;
  /** Something better to do first. */
  instead?: Omit<Answer, 'kind'>;
};

/** Only for what "Cofnij" cannot take back or what others will notice. */
export const confirm = (t: TFunction<'account'>, { title, text, action, onConfirm, isSafe, instead }: Question) =>
  ask(title, text, [
    ...(instead ? [{ ...instead, kind: 'main' as const }] : []),
    { text: t('cancel'), kind: 'cancel' },
    { text: action, kind: isSafe ? 'main' : 'destructive', onPress: onConfirm },
  ]);
