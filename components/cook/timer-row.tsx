import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Row } from '@/components/native/row';
import type { CookingTimer } from '@/data/cooking';
import { formatCountdown } from '@/date-tools';

/** A started timer. A touch stops it, or puts away one that has ended. */
export function TimerRow({ timer, onStop }: { timer: CookingTimer; onStop: () => void }) {
  const { t } = useTranslation('recipes');
  const left = useSecondsLeft(timer.endsAt);
  return (
    <Row
      name={timer.text}
      value={left ? formatCountdown(left) : t('timer_ended')}
      action={t(left ? 'timer_stop' : 'done')}
      onPress={onStop}
    />
  );
}

const secondsUntil = (time: number) => Math.max(Math.ceil((time - Date.now()) / 1000), 0);

/** Counted from the clock, so it is right also after the phone was locked. */
function useSecondsLeft(endsAt: number) {
  const [left, setLeft] = useState(() => secondsUntil(endsAt));
  const isEnded = left === 0;
  useEffect(() => {
    if (isEnded) return;
    const timer = setInterval(() => setLeft(secondsUntil(endsAt)), 250);
    return () => clearInterval(timer);
  }, [endsAt, isEnded]);
  return left;
}
