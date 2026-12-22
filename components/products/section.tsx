import type { ReactNode } from 'react';
import { View } from 'react-native';
import { Text } from '@/components/ui/text';
import { GUTTER } from '@/constants/layout';
import { createStyles } from '@/hooks/use-styles';

/** A titled part of the product's screen. */
export function Section({ title, children }: { title: string; children: ReactNode }) {
  const styles = useStyles();
  return (
    <View style={styles.section}>
      <Text variant="heading" accessibilityRole="header" style={styles.title}>
        {title}
      </Text>
      {children}
    </View>
  );
}

const useStyles = createStyles(() => ({
  section: { paddingTop: 32, paddingHorizontal: GUTTER },
  title: { paddingBottom: 6 },
}));
