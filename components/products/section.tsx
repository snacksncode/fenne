import type { ReactNode } from 'react';
import { View } from 'react-native';
import { Text } from '@/components/ui/text';
import { GUTTER } from '@/constants/layout';
import { createStyles } from '@/hooks/use-styles';

/** A titled part of the product's screen. */
export function Section({ title, note, children }: { title: string; note?: string; children: ReactNode }) {
  const styles = useStyles();
  return (
    <View style={styles.section}>
      <Text variant="heading" accessibilityRole="header" style={styles.title}>
        {title}
      </Text>
      {note && (
        <Text variant="detail" color="textMuted" style={styles.note}>
          {note}
        </Text>
      )}
      {children}
    </View>
  );
}

const useStyles = createStyles(() => ({
  section: { paddingTop: 32, paddingHorizontal: GUTTER },
  title: { paddingBottom: 6 },
  note: { paddingBottom: 8 },
}));
