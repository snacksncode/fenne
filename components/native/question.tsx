import type { ReactNode } from 'react';
import { ScrollView, View } from 'react-native';
import { Text } from '@/components/native/text';
import { Touch } from '@/components/native/touch';
import { Glass } from '@/components/ui/glass';
import { createStyles, SurfaceContext } from '@/hooks/use-styles';
import { haptics } from '@/lib/haptics';

type Answer = { label: string; onPress: () => void };
type Props = {
  children: ReactNode;
  answers: Answer[];
  /** Not to be asked again. Words next to the question, because it is not an answer. */
  refusal?: Answer;
};

/** For `question` of a page. It can be left without an answer. Low, with one line of answers that moves sideways. */
export function Question({ children, answers, refusal }: Props) {
  const styles = useStyles();
  const press = ({ onPress }: Answer) => {
    haptics.tap();
    onPress();
  };
  return (
    <Glass style={styles.card}>
      <View style={styles.top}>
        <Text variant="headline" accessibilityLiveRegion="polite" style={styles.question}>
          {children}
        </Text>
        {refusal && (
          <Touch accessibilityLabel={refusal.label} hitSlop={12} onPress={() => press(refusal)}>
            <Text variant="subheadline" color="labelMuted">
              {refusal.label}
            </Text>
          </Touch>
        )}
      </View>
      {/* On dark glass the buttons of a page could not be told from it. */}
      <SurfaceContext value="card">
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          style={styles.line}
          contentContainerStyle={styles.answers}
        >
          {answers.map((answer) => (
            <Choice key={answer.label} {...answer} onPress={() => press(answer)} />
          ))}
        </ScrollView>
      </SurfaceContext>
    </Glass>
  );
}

function Choice({ label, onPress }: Answer) {
  const styles = useStyles();
  return (
    <Touch accessibilityLabel={label} onPress={onPress} containerStyle={styles.place} style={styles.answer}>
      <Text variant="section">{label}</Text>
    </Touch>
  );
}

const SPACE = 14;
const useStyles = createStyles((colors) => ({
  card: { gap: 10, paddingVertical: SPACE, borderRadius: 25, borderCurve: 'continuous' },
  top: { flexDirection: 'row', alignItems: 'baseline', gap: 12, paddingHorizontal: SPACE + 2 },
  question: { flex: 1 },
  // Not over the round corners. Hiding what is outside the glass would also hide its shadow.
  line: { marginHorizontal: 3 },
  answers: { flexGrow: 1, gap: 6, paddingHorizontal: SPACE - 3 },
  place: { flexGrow: 1 },
  answer: {
    minWidth: 56,
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 12,
    borderRadius: 22,
    backgroundColor: colors.control,
  },
}));
