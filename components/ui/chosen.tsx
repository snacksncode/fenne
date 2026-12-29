import { StyleSheet, View } from 'react-native';
import { Text } from '@/components/native/text';
import { OpenArrow } from '@/components/ui/open-arrow';

/** What was chosen from a list, at the end of a `LineRow` that opens it. The same as in a `Row` of the settings. It is not a `Pill`: an orange pill is always an amount. */
export function Chosen({ isOpen, children }: { /** Its menu. */ isOpen?: boolean; children: string }) {
  return (
    <View style={s.chosen}>
      <Text variant="subheadline" color="onSurfaceMuted" numberOfLines={1} style={{ flexShrink: 1 }}>{children}</Text>
      <OpenArrow isOpen={isOpen} />
    </View>
  );
}

const s = StyleSheet.create({
  // Its sign ends where the pills do, not its box.
  chosen: { flexShrink: 1, marginRight: -4, flexDirection: 'row', alignItems: 'center', gap: 8 },
});
