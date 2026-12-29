import { StyleSheet, View } from 'react-native';
import { Text } from '@/components/native/text';
import { OpenArrow } from '@/components/ui/open-arrow';

export function Chosen({ isOpen, children }: { isOpen?: boolean; children: string }) {
  return (
    <View style={s.chosen}>
      <Text variant="subheadline" color="onSurfaceMuted" numberOfLines={1} style={{ flexShrink: 1 }}>{children}</Text>
      <OpenArrow isOpen={isOpen} />
    </View>
  );
}

const s = StyleSheet.create({
  chosen: { flexShrink: 1, marginRight: -4, flexDirection: 'row', alignItems: 'center', gap: 8 },
});
