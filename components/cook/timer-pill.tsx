import { useEffect, useEffectEvent, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, View } from 'react-native';
import { Mark } from '@/components/native/mark';
import { SystemIcon } from '@/components/native/system-icon';
import { Text } from '@/components/native/text';
import { Glass } from '@/components/native/glass';
import type { CookingTimer } from '@/data/cooking';
import { formatCountdown } from '@/date-tools';
import { createStyles, useColors } from '@/hooks/use-styles';
import { haptics } from '@/lib/haptics';

type Props = {
  timer: CookingTimer;
  /** Of its step, to tell apart a few timers. */
  number: number | null;
  /** Leads to the step where it was started. */
  onPress: () => void;
  /** Stops it, or puts away one that has ended. */
  onStop: () => void;
};

/** A started timer, above the buttons. One that has ended turns dark. */
export function TimerPill({ timer, number, onPress, onStop }: Props) {
  const { t } = useTranslation('recipes');
  const styles = useStyles();
  const colors = useColors();
  const left = useSecondsLeft(timer.endsAt);
  const content = (
    <>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${timer.text}, ${left ? formatCountdown(left) : t('timer_ended')}`}
        onPress={onPress}
        style={styles.time}
      >
        {number === null ? (
          <SystemIcon of="time" size={18} color={left ? 'labelMuted' : 'onText'} />
        ) : (
          <Mark size={24} background={left ? colors.overlay : colors.onText}>
            <Text variant="section" maxFontSizeMultiplier={1.2}>
              {number}
            </Text>
          </Mark>
        )}
        <Text variant="headline" color={left ? 'label' : 'onText'} maxFontSizeMultiplier={1.6}>
          {left ? formatCountdown(left) : timer.text}
        </Text>
      </Pressable>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${t(left ? 'timer_stop' : 'done')}, ${timer.text}`}
        onPress={() => {
          haptics.tap();
          onStop();
        }}
        style={styles.stop}
      >
        <SystemIcon of={left ? 'close' : 'check'} size={18} color={left ? 'labelMuted' : 'onText'} />
      </Pressable>
    </>
  );
  return left ? (
    <Glass style={styles.pill}>{content}</Glass>
  ) : (
    <View style={[styles.pill, styles.ended]}>{content}</View>
  );
}

const secondsUntil = (time: number) => Math.max(Math.ceil((time - Date.now()) / 1000), 0);

/** Counted from the clock, so it is right also after the phone was locked. */
function useSecondsLeft(endsAt: number) {
  const [left, setLeft] = useState(() => secondsUntil(endsAt));
  const isEnded = left === 0;
  const count = useEffectEvent(() => {
    setLeft(secondsUntil(endsAt));
    if (!secondsUntil(endsAt)) haptics.done();
  });
  useEffect(() => {
    if (isEnded) return;
    const timer = setInterval(() => count(), 250);
    return () => clearInterval(timer);
  }, [isEnded]);
  return left;
}

const useStyles = createStyles((colors) => ({
  pill: { flexDirection: 'row', minHeight: 44, borderRadius: 22 },
  ended: { backgroundColor: colors.text },
  time: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingLeft: 14 },
  stop: { width: 44, alignItems: 'center', justifyContent: 'center' },
}));
