import type { LucideIcon } from 'lucide-react-native';
import type { ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { KeyboardStickyView } from 'react-native-keyboard-controller';
import { FLOAT } from '@/constants/design';
import { Glass } from '@/components/native/glass';
import { useColors } from '@/hooks/use-styles';
import { haptics } from '@/lib/haptics';

/** Stands on the keyboard while something longer is being written, like in Notes. */
export const Toolbar = ({ children }: { children: ReactNode }) => (
  <KeyboardStickyView pointerEvents="box-none" style={s.sticky}>
    <Glass isAlive style={s.toolbar}>{children}</Glass>
  </KeyboardStickyView>
);

type ToolProps = { name: string; Icon: LucideIcon; isOn?: boolean; isOff?: boolean; onPress: () => void };

export function Tool({ name, Icon, isOn, isOff, onPress }: ToolProps) {
  const c = useColors();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={name}
      accessibilityState={{ selected: isOn, disabled: isOff }}
      disabled={isOff}
      onPress={() => {
        haptics.select();
        onPress();
      }}
      style={({ pressed }) => [s.tool, (isOn || pressed) && { backgroundColor: c.floatingSelected }]}
    >
      <View style={isOff && s.off}><Icon size={20} color={c.onSurface} strokeWidth={2.2} /></View>
    </Pressable>
  );
}

/** Keeps the last tool at the right end. */
export const ToolSpace = () => <View style={s.space} />;

const s = StyleSheet.create({
  sticky: { position: 'absolute', left: 0, right: 0, bottom: 0, paddingVertical: 8, paddingHorizontal: FLOAT },
  toolbar: { flexDirection: 'row', alignItems: 'center', gap: 2, padding: 4, borderRadius: 26, borderCurve: 'continuous' },
  tool: { width: 48, flexShrink: 1, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  off: { opacity: 0.3 },
  space: { flex: 1 },
});
