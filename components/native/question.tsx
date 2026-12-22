import type { ReactNode } from 'react';
import { View } from 'react-native';
import { Button } from '@/components/native/button';
import { Text } from '@/components/native/text';
import { Glass } from '@/components/ui/glass';
import { createStyles } from '@/hooks/use-styles';

type Props = { children: ReactNode; answers: { label: string; onPress: () => void }[] };

/** For `question` of a page. It can be left without an answer. */
export function Question({ children, answers }: Props) {
  const styles = useStyles();
  return (
    <Glass style={styles.card}>
      <Text variant="headline" accessibilityLiveRegion="polite">
        {children}
      </Text>
      <View style={styles.answers}>
        {answers.map(({ label, onPress }) => (
          <Button key={label} variant="soft" title={label} onPress={onPress} style={styles.answer} />
        ))}
      </View>
    </Glass>
  );
}

const useStyles = createStyles(() => ({
  card: { gap: 12, padding: 16, borderRadius: 26, borderCurve: 'continuous' },
  answers: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  answer: { minHeight: 44, flexGrow: 1, paddingHorizontal: 14 },
}));
