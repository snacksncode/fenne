import { Check } from 'lucide-react-native';
import type { ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Text } from '@/components/native/text';
import { MARGIN } from '@/constants/design';
import { useColors } from '@/hooks/use-styles';
import { haptics } from '@/lib/haptics';

/** One of a few in a sheet. It lies on the page itself, so under the finger it is lifted to a card. */
export function ChoiceRow({ name, leading, isChosen, onPress }: { name: string; leading?: ReactNode; isChosen: boolean; onPress: () => void }) {
  const c = useColors();
  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityState={{ checked: isChosen }}
      onPress={() => {
        haptics.select();
        onPress();
      }}
      style={({ pressed }) => [s.row, pressed && { backgroundColor: c.card }]}
    >
      {leading}
      <Text variant="headline" numberOfLines={2} style={s.name}>{name}</Text>
      {isChosen && <Check size={22} color={c.accentIcon} strokeWidth={2.6} />}
    </Pressable>
  );
}

export const ChoiceRows = ({ children }: { children: ReactNode }) => <View accessibilityRole="radiogroup" style={s.rows}>{children}</View>;

const s = StyleSheet.create({
  // The rows have a margin of their own, 14.
  rows: { paddingHorizontal: MARGIN - 14, paddingTop: 8 },
  row: { minHeight: 58, flexDirection: 'row', alignItems: 'center', gap: 14, paddingHorizontal: 14, paddingVertical: 8 },
  name: { flex: 1 },
});
