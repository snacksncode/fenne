import type { ReactNode } from 'react';
import { Pressable, type PressableProps, StyleSheet, View } from 'react-native';
import { MARGIN } from '@/constants/design';
import { useLargeText } from '@/hooks/use-large-text';
import { useColors } from '@/hooks/use-styles';
import { haptics } from '@/lib/haptics';

type Props = {
  children: ReactNode;
  label: string;
  isFirst: boolean;
  /** In large text the amount goes under the name. */
  isStacked?: boolean;
  /** For a row with a photo in it, or beside such rows. */
  isTall?: boolean;
  /** For a row that ends with a `Switch`. */
  isOn?: boolean;
  /** Without it the row only tells. */
  onPress?: () => void;
  /** From `swipeActionsOf`. */
  actions?: Pick<PressableProps, 'accessibilityActions' | 'onAccessibilityAction'>;
};

/** One of many things straight on the page, with a thin line between them. The ends of the page belong to the row too. */
export function LineRow({ children, label, isFirst, isStacked, isTall, isOn, onPress, actions }: Props) {
  const c = useColors();
  const isLargeText = useLargeText();
  return (
    <Pressable
      {...actions}
      accessibilityRole={isOn !== undefined ? 'switch' : onPress && 'button'}
      accessibilityState={isOn === undefined ? undefined : { checked: isOn }}
      accessibilityLabel={label}
      disabled={!onPress}
      onPress={() => {
        if (isOn !== undefined) haptics.select();
        onPress?.();
      }}
      style={({ pressed }) => [s.wide, pressed && { backgroundColor: c.pressed }]}
    >
      <View style={[s.row, { borderTopWidth: isFirst ? 0 : 1, borderColor: c.divider }, isTall && s.tall, isStacked && isLargeText && s.stacked]}>{children}</View>
    </Pressable>
  );
}

const s = StyleSheet.create({
  wide: { marginHorizontal: -MARGIN, paddingHorizontal: MARGIN },
  row: { minHeight: 52, paddingVertical: 11, flexDirection: 'row', alignItems: 'center', gap: 12 },
  tall: { minHeight: 74, paddingVertical: 8 },
  stacked: { flexDirection: 'column', alignItems: 'flex-start', gap: 6 },
});
