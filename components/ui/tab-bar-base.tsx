import { StyleSheet, View } from 'react-native';
import { FLOAT } from '@/constants/design';
import { hasLiquidGlass } from '@/hooks/use-glass';
import { useColors } from '@/hooks/use-styles';

const HEIGHT = 62;

/** Lies right under the system's tab bar, whose glass cannot be given a color, and makes it as light as our own glass. */
export function TabBarBase() {
  const c = useColors();
  if (!hasLiquidGlass) return null;
  return <View pointerEvents="none" style={[s.base, { backgroundColor: `${c.floating}b3` }]} />;
}

const s = StyleSheet.create({
  base: { position: 'absolute', left: FLOAT, right: FLOAT, bottom: FLOAT, height: HEIGHT, borderRadius: HEIGHT / 2 },
});
