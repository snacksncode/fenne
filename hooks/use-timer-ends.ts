import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { AccessibilityInfo, AppState } from 'react-native';
import { useTimers } from '@/data/cooking';
import { haptics } from '@/lib/haptics';
import { ring } from '@/lib/timer-sound';

/** What ended longer ago has already rung as a notification, while the app was away. */
const LATE = 2000;

/** Says that a timer has ended, on whatever screen somebody is. For the layout of all screens. */
export function useTimerEnds() {
  const { t } = useTranslation('recipes');
  const { timers } = useTimers();
  /** The end that was said last. */
  const [said, setSaid] = useState(() => Date.now());
  useEffect(() => {
    const ends = timers.flatMap(({ endsAt }) => (endsAt !== null && endsAt > said ? endsAt : []));
    if (ends.length === 0) return;
    const next = Math.min(...ends);
    const timeout = setTimeout(() => {
      setSaid(next);
      // The system may leave the app running for a while after it went to the background. There the notification rings.
      if (Date.now() - next > LATE || AppState.currentState === 'background') return;
      haptics.done();
      void ring();
      AccessibilityInfo.announceForAccessibility(timers.filter(({ endsAt }) => endsAt === next).map(({ name }) => `${t('timer_ended')}, ${name}`).join('. '));
    }, Math.max(0, next - Date.now()));
    return () => clearTimeout(timeout);
  }, [timers, said, t]);
}
