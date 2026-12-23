import { StyleSheet } from 'react-native';
import { Text } from '@/components/native/text';
import { MARGIN } from '@/constants/design';

/** The name of a part of a recipe, close to what it names. */
export const Heading = ({ children }: { children: string }) => (
  <Text variant="section" color="labelMuted" accessibilityRole="header" style={styles.heading}>
    {children}
  </Text>
);

const styles = StyleSheet.create({
  // Over the first row, whose background would cut the ends of the letters.
  heading: { marginTop: 28, marginBottom: -2, paddingHorizontal: MARGIN, zIndex: 1 },
});
