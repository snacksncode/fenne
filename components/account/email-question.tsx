import * as SecureStore from 'expo-secure-store';
import { atom, useAtomValue, useSetAtom } from 'jotai';
import { AtSign } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { Question } from '@/components/ui/question';
import { useSession } from '@/hooks/use-session';
import { useMe } from '@/data/account';
import { useRecipes } from '@/data/recipes';
import { openSheet } from '@/lib/sheets';

const ANSWERED_KEY = 'email-question-answered';
const answeredAtom = atom(!!SecureStore.getItem(ANSWERED_KEY));

/** Once somebody without an e-mail has recipes to lose, but not just after the start, when shopping comes first. */
export function useAsksForEmail() {
  const isAnswered = useAtomValue(answeredAtom);
  // Zero until somebody logs in or changes the household, so the session is from an earlier start.
  const isLaterStart = useSession().revision === 0;
  const me = useMe().data;
  const recipes = useRecipes().data;
  return !isAnswered && isLaterStart && me?.email === null && !!recipes?.length;
}

/** Without an e-mail nobody can get back to their recipes from another phone. */
export function EmailQuestion() {
  const { t } = useTranslation('account');
  const setIsAnswered = useSetAtom(answeredAtom);
  const answer = (isYes: boolean) => {
    SecureStore.setItem(ANSWERED_KEY, 'true');
    setIsAnswered(true);
    if (isYes) void openSheet('email');
  };
  return (
    <Question
      Icon={AtSign}
      answers={[
        { label: t('yes'), isMain: true, onPress: () => answer(true) },
        { label: t('no'), onPress: () => answer(false) },
      ]}
    >
      {t('email_question')}
    </Question>
  );
}
