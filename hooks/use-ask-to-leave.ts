import { useTranslation } from 'react-i18next';
import { ask } from '@/lib/ask';

type Leaving = {
  /** Of something new. Otherwise the question is about changes. */
  title?: string;
  /** Missing when it cannot be saved yet. */
  onSave?: () => void;
  onDiscard: () => void;
};

/** The question before closing what has changes in it. */
export function useAskToLeave() {
  const { t } = useTranslation();
  return ({ title, onSave, onDiscard }: Leaving) =>
    ask(title ?? t(onSave ? 'leaving.save' : 'leaving.discard'), undefined, [
      ...(onSave ? [{ text: t('leaving.yes'), kind: 'main' as const, onPress: onSave }] : []),
      { text: t('leaving.stay'), kind: 'cancel' },
      { text: t('leaving.no'), kind: 'destructive', onPress: onDiscard },
    ]);
}
