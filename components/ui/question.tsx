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

type Answer = { label: string; isMain?: boolean; onPress: () => void };
type Props = {
  children: ReactNode;
  Icon?: LucideIcon;
  iconColor?: string;
  answers: Answer[];
  refusal?: Answer;
  onClose?: () => void;
};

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
const ROOM = 10;
const styles = StyleSheet.create({
  card: { paddingBottom: SPACE, borderRadius: SPACE + 22, borderCurve: 'continuous' },
  top: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16 },
  question: { flex: 1, paddingVertical: 12 },
  icon: { alignSelf: 'flex-start', marginTop: 12 },
  refusal: { minHeight: 44, justifyContent: 'center' },
  close: { width: 44, height: 44, marginRight: -12, marginLeft: -8, alignItems: 'center', justifyContent: 'center' },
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
