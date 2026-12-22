import { Minus, Plus } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import { Icon } from '@/components/ui/icon';
import { Text } from '@/components/ui/text';
import { Touchable } from '@/components/ui/touchable';
import { createStyles } from '@/hooks/use-styles';

type Props = {
  /** The amount in words, e.g. "2 × 500 g". */
  value: string;
  /** Missing when it cannot be less or more. */
  onLess?: () => void;
  onMore?: () => void;
};

export function Stepper({ value, onLess, onMore }: Props) {
  const { t } = useTranslation();
  const styles = useStyles();
  const button = (icon: typeof Plus, label: string, onPress?: () => void) => (
    <Touchable
      haptic="select"
      accessibilityLabel={label}
      accessibilityState={{ disabled: !onPress }}
      disabled={!onPress}
      onPress={() => onPress?.()}
      style={[styles.button, !onPress && styles.disabled]}
    >
      <Icon of={icon} />
    </Touchable>
  );
  return (
    <View style={styles.stepper}>
      {button(Minus, t('less'), onLess)}
      <Text variant="heading" accessibilityLiveRegion="polite" style={styles.value}>
        {value}
      </Text>
      {button(Plus, t('more'), onMore)}
    </View>
  );
}

const useStyles = createStyles((colors) => ({
  stepper: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  button: {
    width: 52,
    height: 52,
    borderRadius: 26,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.fill,
  },
  disabled: { opacity: 0.4 },
  value: { flex: 1, textAlign: 'center', fontSize: 22, lineHeight: 28, fontVariant: ['tabular-nums'] },
}));
