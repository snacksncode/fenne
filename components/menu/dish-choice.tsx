import type { ComponentProps } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { DishRow } from '@/components/menu/dish-row';
import { createStyles } from '@/hooks/use-styles';
import { haptics } from '@/lib/haptics';

/** A dish to pick in a sheet. */
export function DishChoice({ onPick, ...dish }: ComponentProps<typeof DishRow> & { onPick: () => void }) {
  const styles = useStyles();
  return (
    <Pressable
      accessibilityRole="button"
      onPress={() => {
        haptics.tap();
        onPick();
      }}
      style={({ pressed }) => [styles.row, pressed && styles.pressed]}
    >
      <DishRow {...dish} />
      <View style={styles.line} />
    </Pressable>
  );
}

const useStyles = createStyles((colors) => ({
  // Reaches both edges of the sheet.
  row: { flexDirection: 'row', marginHorizontal: -22, paddingHorizontal: 22 },
  line: { position: 'absolute', left: 22, right: 0, bottom: 0, height: StyleSheet.hairlineWidth * 2, backgroundColor: colors.line },
  pressed: { backgroundColor: colors.fill },
}));
