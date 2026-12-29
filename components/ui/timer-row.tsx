import { Pause, Play, Timer, X } from 'lucide-react-native';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, View } from 'react-native';
import { MovingView } from '@/components/native/moving-view';
import { Text } from '@/components/native/text';
import { GlassTouch } from '@/components/native/glass-touch';
import { Touch } from '@/components/native/touch';
import { appear, vanish } from '@/constants/motion';
import type { CookingTimer } from '@/data/cooking';
import { formatCountdown } from '@/date-tools';
import { useColors } from '@/hooks/use-styles';
import { haptics } from '@/lib/haptics';

export const RADIUS = 28;
export const LARGEST = 1.35;

export type Counted = { timer: CookingTimer; seconds: number };

type Look = Counted & {
  color: string;
};
const isPaused = ({ timer, seconds }: Counted) => timer.endsAt === null && seconds > 0;

export function TimerTime({ timer, seconds, color, isSmall }: Look & { isSmall?: boolean }) {
  const time = useTimeOf(seconds);
  const dim = isPaused({ timer, seconds }) ? 0.7 : isSmall ? 0.85 : 1;
  return (
    <Text variant={isSmall ? 'section' : 'title2'} numberOfLines={1} adjustsFontSizeToFit={!isSmall} maxFontSizeMultiplier={LARGEST} style={[s.time, !isSmall && s.big, { color, opacity: dim }]}>
      {time}
    </Text>
  );
}

const useTimeOf = (seconds: number) => {
  const { t } = useTranslation('recipes');
  return seconds === 0 ? t('timer_ended') : formatCountdown(seconds);
};

type Props = Look & {
  height: number;
  name: string;
  onOpen: () => void;
  children: ReactNode;
};

export function TimerRow({ timer, seconds, color, height, name, onOpen, children }: Props) {
  const time = useTimeOf(seconds);
  return (
    <View style={[s.row, { height }]}>
      <Timer size={22} color={color} strokeWidth={2.2} />
      <Pressable accessibilityRole="button" accessibilityLabel={`${timer.name}, ${time}`} onPress={onOpen} style={s.words}>
        <Text variant="footnote" numberOfLines={1} maxFontSizeMultiplier={LARGEST} style={{ color }}>{name}</Text>
        <TimerTime timer={timer} seconds={seconds} color={color} />
      </Pressable>
      {children}
    </View>
  );
}

type ControlsProps = Look & { onPause: () => void; onResume: () => void; onClose: () => void };

export function TimerControls({ timer, seconds, color, onPause, onResume, onClose }: ControlsProps) {
  const { t } = useTranslation('recipes');
  const c = useColors();
  const isStill = isPaused({ timer, seconds });
  const Toggle = isStill ? Play : Pause;
  return (
    <MovingView entering={appear} exiting={vanish} style={s.controls}>
      {seconds > 0 && (
        <GlassTouch
          accessibilityLabel={t(isStill ? 'timer_resume' : 'timer_pause', { name: timer.name })}
          onPress={() => {
            haptics.tap();
            if (isStill) onResume();
            else onPause();
          }}
          tint={isStill ? c.floatingSelected : c.pillPressed}
          edge={isStill ? c.cardOutline : c.pillOutline}
          style={s.round}
        >
          <Toggle size={18} color={color} fill={color} strokeWidth={2} style={{ marginLeft: isStill ? 2 : 0 }} />
        </GlassTouch>
      )}
      <TimerClose timer={timer} color={color} onClose={onClose} />
    </MovingView>
  );
}

export function TimerClose({ timer, color, onClose }: Pick<ControlsProps, 'timer' | 'color' | 'onClose'>) {
  const { t } = useTranslation('recipes');
  return (
    <Touch
      accessibilityLabel={t('timer_close', { name: timer.name })}
      onPress={() => {
        haptics.tap();
        onClose();
      }}
      style={s.round}
    >
      <X size={20} color={color} strokeWidth={2.4} />
    </Touch>
  );
}

const s = StyleSheet.create({
  row: { paddingLeft: 18, paddingRight: 5, flexDirection: 'row', alignItems: 'center', gap: 10 },
  words: { flex: 1, minHeight: 44, justifyContent: 'center' },
  time: { fontVariant: ['tabular-nums'] },
  big: { marginTop: -1, fontSize: 20, lineHeight: 24 },
  controls: { flexDirection: 'row', gap: 2, marginLeft: -6 },
  round: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
});
