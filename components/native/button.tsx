import { ActivityIndicator, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { SystemIcon, type IconName } from '@/components/native/system-icon';
import { Text } from '@/components/native/text';
import { Touch } from '@/components/native/touch';
import { useOnce } from '@/components/native/use-once';
import { Glass } from '@/components/native/glass';
import { BAR_HEIGHT } from '@/constants/design';
import { createStyles, useColors } from '@/hooks/use-styles';
import { haptics } from '@/lib/haptics';

type Props = {
  title: string;
  symbol?: IconName;
  /** `main` once on a screen, `quiet` for the rest, `chosen` for the one that is true now, `glass` above the content. */
  variant?: 'main' | 'quiet' | 'chosen' | 'glass';
  isLoading?: boolean;
  isDisabled?: boolean;
  /** With a promise, other touches are ignored until it ends. */
  onPress: () => unknown;
  style?: StyleProp<ViewStyle>;
};

/** Removing is a red row instead. */
export function Button({ title, symbol, variant = 'quiet', isLoading, isDisabled, onPress, style }: Props) {
  const styles = useStyles();
  const colors = useColors();
  const press = useOnce(() => {
    haptics.tap();
    return onPress();
  });
  const isMuted = variant === 'main' && isDisabled;
  const color = isMuted ? 'onPrimaryOff' : variant === 'main' ? 'onPrimary' : variant === 'chosen' ? 'onText' : 'label';
  const isOff = isLoading || isDisabled;
  return (
    <Touch
      accessibilityLabel={title}
      accessibilityState={{ disabled: isOff, busy: isLoading, selected: variant === 'chosen' || undefined }}
      disabled={isOff}
      onPress={press}
      containerStyle={style}
      style={[styles.button, styles[isMuted ? 'muted' : variant]]}
    >
      {variant === 'glass' && <Glass style={[StyleSheet.absoluteFill, styles.round]} />}
      {/* Not the button itself: glass inside something half transparent is not drawn. */}
      <View style={[styles.content, isDisabled && !isMuted && styles.off, isLoading && styles.hidden]}>
        {symbol && <SystemIcon of={symbol} size={20} color={color} />}
        <Text variant="headline" color={color} numberOfLines={2} style={styles.title}>
          {title}
        </Text>
      </View>
      {isLoading && <ActivityIndicator color={colors[color]} style={styles.spinner} />}
    </Touch>
  );
}

const useStyles = createStyles((colors) => ({
  button: {
    minHeight: BAR_HEIGHT,
    borderRadius: BAR_HEIGHT / 2,
    borderCurve: 'continuous',
    justifyContent: 'center',
    paddingHorizontal: 20,
    paddingVertical: 8,
  },
  round: { borderRadius: BAR_HEIGHT / 2 },
  main: { backgroundColor: colors.primary },
  muted: { backgroundColor: colors.primaryOff },
  quiet: { backgroundColor: colors.control },
  glass: {},
  chosen: { backgroundColor: colors.text },
  off: { opacity: 0.45 },
  content: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
  title: { flexShrink: 1, textAlign: 'center' },
  hidden: { opacity: 0 },
  spinner: { position: 'absolute', alignSelf: 'center' },
}));
