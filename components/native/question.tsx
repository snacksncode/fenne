import type { ReactNode } from 'react';
import { View } from 'react-native';
import { Button } from '@/components/native/button';
import { Text } from '@/components/native/text';
import { Glass } from '@/components/ui/glass';
import { createStyles, SurfaceContext } from '@/hooks/use-styles';

type Props = { children: ReactNode; answers: { label: string; onPress: () => void }[] };

/** For `question` of a page. It can be left without an answer. */
export function Question({ children, answers }: Props) {
  const styles = useStyles();
  return (
    <Glass style={styles.card}>
      <Text variant="headline" accessibilityLiveRegion="polite">
        {children}
      </Text>
      {/* On dark glass the buttons of a page could not be told from it. */}
      <SurfaceContext value="card">
        <View style={styles.answers}>
          {answers.map(({ label, onPress }) => (
            <Button key={label} variant="quiet" title={label} onPress={onPress} style={styles.answer} />
          ))}
        </View>
      </SurfaceContext>
    </Glass>
  );
}

const useStyles = createStyles(() => ({
  card: { gap: 12, padding: 16, borderRadius: 25, borderCurve: 'continuous' },
  answers: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  answer: { flexGrow: 1, minWidth: '30%' },
}));
