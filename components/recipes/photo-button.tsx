import { GlassView } from 'expo-glass-effect';
import { StyleSheet, View } from 'react-native';
import { SystemIcon, type IconName } from '@/components/native/system-icon';
import { Touch } from '@/components/native/touch';
import { useGlass } from '@/hooks/use-glass';
import { createStyles, useColors } from '@/hooks/use-styles';
import { haptics } from '@/lib/haptics';

/** A round button on a photo. */
export function PhotoButton({ symbol, label, onPress }: { symbol: IconName; label: string; onPress: () => void }) {
  return (
    <Touch
      accessibilityLabel={label}
      hitSlop={4}
      onPress={() => {
        haptics.tap();
        onPress();
      }}
    >
      <PhotoGlass symbol={symbol} size={44} />
    </Touch>
  );
}

/** Lets the photo through, but only as much as keeps the symbol readable on a white and on a black one. */
export function PhotoGlass({ symbol, size }: { symbol: IconName; size: number }) {
  const styles = useStyles();
  const { glass } = useColors();
  const shape = [styles.round, { width: size, height: size, borderRadius: size / 2 }];
  const icon = <SystemIcon isFixed of={symbol} size={21} />;
  if (!useGlass()) return <View style={[shape, styles.solid]}>{icon}</View>;
  return (
    <GlassView style={shape}>
      {/* The glass itself would turn this color into yellow. */}
      <View style={[StyleSheet.absoluteFill, shape, { backgroundColor: `${glass.slice(0, 7)}bd` }]} />
      {icon}
    </GlassView>
  );
}

const useStyles = createStyles((colors) => ({
  round: { alignItems: 'center', justifyContent: 'center' },
  solid: { backgroundColor: colors.bar },
}));
