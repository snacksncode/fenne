import { type LucideIcon, X } from 'lucide-react-native';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { ScrollView, StyleSheet, View } from 'react-native';
import { MovingView } from '@/components/native/moving-view';
import { Glass } from '@/components/native/glass';
import { GlassTouch } from '@/components/native/glass-touch';
import { Text } from '@/components/native/text';
import { Touch } from '@/components/native/touch';
import { BUTTON_GAP } from '@/constants/design';
import { rise, sink } from '@/constants/motion';
import { useColors } from '@/hooks/use-styles';
import { haptics } from '@/lib/haptics';

type Answer = { label: string; /** Orange, for the one that we ask for. */ isMain?: boolean; onPress: () => void };
type Props = {
  children: ReactNode;
  /** What it is about, at a glance. */
  Icon?: LucideIcon;
  iconColor?: string;
  answers: Answer[];
  /** Not to be asked again. Words next to the question, because it is not an answer. */
  refusal?: Answer;
  /** Puts it away for now, when no answer does that. */
  onClose?: () => void;
};

/** Inside `Notices`. It can be left without an answer. Low, with one line of answers that moves sideways. */
export function Question({ children, Icon, iconColor, answers, refusal, onClose }: Props) {
  const { t } = useTranslation();
  const c = useColors();
  const withTap = (onPress: () => void) => () => {
    haptics.tap();
    onPress();
  };
  return (
    <MovingView entering={rise} exiting={sink}><Glass isAlive style={styles.card}>
      <View style={styles.top}>
        {Icon && <Icon size={22} color={iconColor ?? c.accentIcon} strokeWidth={2.2} style={styles.icon} />}
        <Text variant="headline" accessibilityLiveRegion="polite" numberOfLines={3} style={styles.question}>
          {children}
        </Text>
        {refusal && (
          <Touch accessibilityLabel={refusal.label} onPress={withTap(refusal.onPress)} style={styles.refusal}>
            <Text variant="subheadline" color="onSurfaceMuted">
              {refusal.label}
            </Text>
          </Touch>
        )}
        {onClose && (
          <Touch accessibilityLabel={t('close')} onPress={withTap(onClose)} style={styles.close}>
            <X size={20} color={c.onSurfaceMuted} strokeWidth={2.2} />
          </Touch>
        )}
      </View>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        style={styles.line}
        contentContainerStyle={styles.answers}
      >
        {answers.map((answer) => (
          <Choice key={answer.label} {...answer} onPress={withTap(answer.onPress)} />
        ))}
      </ScrollView>
    </Glass></MovingView>
  );
}

function Choice({ label, isMain, onPress }: Answer) {
  const c = useColors();
  return (
    <GlassTouch accessibilityLabel={label} onPress={onPress} containerStyle={styles.place} tint={isMain ? c.primary : c.answer} isStrong={isMain} edge={isMain ? undefined : c.cardOutline} style={styles.answer}>
      <Text variant="section" color={isMain ? 'onPrimary' : 'onSurface'} numberOfLines={1} style={styles.word}>
        {label}
      </Text>
    </GlassTouch>
  );
}

const SPACE = 12;
/** Around the answers, for how large they get. */
const ROOM = 10;
const styles = StyleSheet.create({
  card: { paddingBottom: SPACE, borderRadius: SPACE + 22, borderCurve: 'continuous' },
  top: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16 },
  question: { flex: 1, paddingVertical: 12 },
  /** Its top is level with the top of the letters. */
  icon: { alignSelf: 'flex-start', marginTop: 12 },
  refusal: { minHeight: 44, justifyContent: 'center' },
  close: { width: 44, height: 44, marginRight: -12, marginLeft: -8, alignItems: 'center', justifyContent: 'center' },
  // Not over the round corners.
  // Higher than the answers, because it cuts off what grows under the finger.
  line: { marginHorizontal: 3, marginVertical: -ROOM },
  answers: { flexGrow: 1, gap: BUTTON_GAP, paddingVertical: ROOM, paddingHorizontal: SPACE - 3 },
  place: { flexGrow: 1 },
  word: { maxWidth: 240 },
  answer: {
    minWidth: 56,
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 16,
    borderRadius: 22,
  },
});
