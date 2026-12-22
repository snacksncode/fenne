import { ActivityIndicator, Pressable, View, type StyleProp, type ViewStyle } from 'react-native';
import { SystemIcon, type IconName } from '@/components/native/system-icon';
import { Text } from '@/components/native/text';
import { createStyles, useColors } from '@/hooks/use-styles';
import { haptics } from '@/lib/haptics';

type Props = {
  title: string;
  symbol?: IconName;
  /** `main` once on a screen, `quiet` for the rest, `chosen` for the one that is true now, `soft` on a card or glass. */
  variant?: 'main' | 'quiet' | 'chosen' | 'soft';
  isLoading?: boolean;
  isDisabled?: boolean;
  onPress: () => void;
  style?: StyleProp<ViewStyle>;
};

/** A button in the content. The main button of a screen belongs to its navigation bar, and removing is a red row. */
export function Button({ title, symbol, variant = 'quiet', isLoading, isDisabled, onPress, style }: Props) {
  const styles = useStyles();
  const colors = useColors();
  const color = variant === 'main' ? 'onPrimary' : variant === 'chosen' ? 'cell' : 'label';
  const isOff = isLoading || isDisabled;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={title}
      accessibilityState={{ disabled: isOff, busy: isLoading, selected: variant === 'chosen' || undefined }}
      disabled={isOff}
      onPress={() => {
        haptics.tap();
        onPress();
      }}
      style={({ pressed }) => [styles.button, styles[variant], (pressed || isDisabled) && styles.pressed, style]}
    >
      <View style={[styles.content, isLoading && styles.hidden]}>
        {symbol && <SystemIcon of={symbol} size={18} color={color} weight="semibold" />}
        <Text variant="headline" color={color} style={styles.title}>
          {title}
        </Text>
      </View>
      {isLoading && <ActivityIndicator color={colors[color]} style={styles.spinner} />}
    </Pressable>
  );
}

const useStyles = createStyles((colors) => ({
  button: { minHeight: 50, borderRadius: 25, borderCurve: 'continuous', justifyContent: 'center', paddingHorizontal: 18, paddingVertical: 8 },
  main: { backgroundColor: colors.primary },
  quiet: { backgroundColor: colors.cell },
  soft: { backgroundColor: colors.control },
  chosen: { backgroundColor: colors.label },
  pressed: { opacity: 0.5 },
  content: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
  title: { flexShrink: 1, textAlign: 'center' },
  hidden: { opacity: 0 },
  spinner: { position: 'absolute', alignSelf: 'center' },
}));
