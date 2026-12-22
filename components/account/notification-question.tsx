import * as SecureStore from 'expo-secure-store';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import { Button } from '@/components/ui/button';
import { Glass } from '@/components/ui/glass';
import { Text } from '@/components/ui/text';
import { useSession } from '@/contexts/session';
import { useFamily } from '@/data/account';
import { useRecipes } from '@/data/recipes';
import { useAllowNotifications, useNotificationPermission } from '@/hooks/use-notifications';
import { createStyles } from '@/hooks/use-styles';

const ANSWERED_KEY = 'notification-question-answered';

/** Asked once, when there is already something to tell about, but not just after logging in. For the dock of a screen. */
export function NotificationQuestion() {
  const { t } = useTranslation('account');
  const styles = useStyles();
  const [isAnswered, setIsAnswered] = useState(() => !!SecureStore.getItem(ANSWERED_KEY));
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
    <Glass style={styles.card}>
      <Text variant="heading">{isShared ? t('notify_list_question') : t('notify_meal_question', { reminder })}</Text>
      <View style={styles.answers}>
        <Button variant="secondary" title={t('yes')} onPress={() => answer(true)} style={styles.answer} />
        <Button variant="secondary" title={t('no')} onPress={() => answer(false)} style={styles.answer} />
      </View>
    </Glass>
  );
}

const useStyles = createStyles(() => ({
  card: { gap: 10, padding: 14, paddingLeft: 18, borderRadius: 26, borderCurve: 'continuous' },
  answers: { flexDirection: 'row', gap: 6 },
  answer: { flexGrow: 1 },
}));
