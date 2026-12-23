import type { ReactNode } from 'react';
import { ScrollView, View } from 'react-native';
import { Text } from '@/components/native/text';
import { Touch } from '@/components/native/touch';
import { Glass } from '@/components/native/glass';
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
        <Text variant="headline" accessibilityLiveRegion="polite" numberOfLines={3} style={styles.question}>
          {children}
        </Text>
        {refusal && (
          <Touch accessibilityLabel={refusal.label} onPress={() => press(refusal)} style={styles.refusal}>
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
      <Text variant="section" numberOfLines={1} style={styles.word}>
        {label}
      </Text>
    </Touch>
  );
}

const SPACE = 14;
const useStyles = createStyles((colors) => ({
  card: { paddingBottom: 2, borderRadius: 25, borderCurve: 'continuous' },
  top: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: SPACE + 2 },
  question: { flex: 1, paddingVertical: 11 },
  refusal: { minHeight: 44, justifyContent: 'center' },
  // Not over the round corners. Hiding what is outside the glass would also hide its shadow.
  line: { marginHorizontal: 3 },
  answers: { flexGrow: 1, gap: 6, paddingHorizontal: SPACE - 3 },
  // Higher than what can be seen, for the finger.
  place: { flexGrow: 1, minHeight: 44 },
  word: { maxWidth: 240 },
  answer: {
    minWidth: 56,
    minHeight: 36,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 12,
    borderRadius: 18,
    backgroundColor: colors.control,
  },
}));
