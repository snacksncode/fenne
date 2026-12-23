import { StyleSheet, View } from 'react-native';
import { SystemIcon } from '@/components/native/system-icon';
import { Text } from '@/components/native/text';

/** What is wrong with the field above it. Never only a color. */
export const Problem = ({ children }: { children: string }) => (
  <View accessible accessibilityLiveRegion="assertive" style={styles.problem}>
    <SystemIcon of="warning" size={18} color="destructive" />
    <Text variant="subheadline" color="destructive" maxFontSizeMultiplier={2} style={styles.text}>
      {children}
    </Text>
  </View>
);

const styles = StyleSheet.create({
  problem: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  text: { flexShrink: 1 },
});
