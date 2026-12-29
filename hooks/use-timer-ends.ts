import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { AccessibilityInfo, AppState } from 'react-native';
import { useTimers } from '@/data/cooking';
import { haptics } from '@/lib/haptics';
import { ring } from '@/lib/timer-sound';

const LATE = 2000;

export function useTimerEnds() {
  const { t } = useTranslation('recipes');
  const { timers } = useTimers();
  const [said, setSaid] = useState(() => Date.now());
  useEffect(() => {
    const ends = timers.flatMap(({ endsAt }) => (endsAt !== null && endsAt > said ? endsAt : []));
    if (ends.length === 0) return;
    const next = Math.min(...ends);
    const timeout = setTimeout(() => {
      setSaid(next);
      if (Date.now() - next > LATE || AppState.currentState === 'background') return;
      haptics.done();
      void ring();
      AccessibilityInfo.announceForAccessibility(timers.filter(({ endsAt }) => endsAt === next).map(({ name }) => `${t('timer_ended')}, ${name}`).join('. '));
    }, Math.max(0, next - Date.now()));
    return () => clearTimeout(timeout);
  }, [timers, said, t]);
}
