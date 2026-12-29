import { useTranslation } from 'react-i18next';
import { ask } from '@/lib/ask';

type Leaving = {
  title?: string;
  onSave?: () => void;
  onDiscard: () => void;
};

export function useAskToLeave() {
  const { t } = useTranslation();
  return ({ title, onSave, onDiscard }: Leaving) =>
    ask(title ?? t(onSave ? 'leaving.save' : 'leaving.discard'), undefined, [
      ...(onSave ? [{ text: t('leaving.yes'), kind: 'main' as const, onPress: onSave }] : []),
      { text: t('leaving.stay'), kind: 'cancel' },
      { text: t('leaving.no'), kind: 'destructive', onPress: onDiscard },
    ]);
}
