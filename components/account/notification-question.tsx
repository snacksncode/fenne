import * as SecureStore from 'expo-secure-store';
import { Bell } from 'lucide-react-native';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Question } from '@/components/ui/question';
import { useSession } from '@/hooks/use-session';
import { useFamily } from '@/data/account';
import { useRecipes } from '@/data/recipes';
import { useAllowNotifications, useNotificationPermission } from '@/hooks/use-notifications';
import { useColors } from '@/hooks/use-styles';

const ANSWERED_KEY = 'notification-question-answered';

/** Asked once, when there is already something to tell about, but not just after logging in. For `Notices`. */
export function NotificationQuestion() {
  const { t } = useTranslation('account');
  const [isAnswered, setIsAnswered] = useState(() => !!SecureStore.getItem(ANSWERED_KEY));
  const c = useColors();
  const { data: permission } = useNotificationPermission();
  const allow = useAllowNotifications();
  // Zero until somebody logs in or changes the household, so the session is from an earlier start.
  const isLaterStart = useSession().revision === 0;
  const isShared = (useFamily().data?.members.length ?? 0) > 1;
  const reminder = useRecipes().data?.find(({ reminder_text }) => reminder_text)?.reminder_text;

  const canAsk = permission?.canAskAgain && !permission.granted;
  if (isAnswered || !canAsk || !isLaterStart || !(isShared || reminder)) return null;

  const answer = (isYes: boolean) => {
    SecureStore.setItem(ANSWERED_KEY, 'true');
    setIsAnswered(true);
    if (isYes) void allow();
  };
  return (
    <Question
      Icon={Bell}
      iconColor={c.reminderIcon}
      answers={[
        { label: t('yes'), isMain: true, onPress: () => answer(true) },
        { label: t('no'), onPress: () => answer(false) },
      ]}
    >
      {isShared ? t('notify_list_question') : t('notify_meal_question', { reminder })}
    </Question>
  );
}
