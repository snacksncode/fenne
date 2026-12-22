import type { LucideIcon } from 'lucide-react-native';
import type { StyleProp, ViewStyle } from 'react-native';
import { Glass } from '@/components/ui/glass';
import { Icon } from '@/components/ui/icon';
import { Touchable } from '@/components/ui/touchable';
import { createStyles } from '@/hooks/use-styles';

type Props = {
  icon: LucideIcon;
  /** For the screen reader. */
  label: string;
  onPress: () => void;
  /** `glass` only above the content, `quiet` in sheets. */
  variant?: 'glass' | 'primary' | 'quiet' | 'plain';
  size?: number;
  isDisabled?: boolean;
  style?: StyleProp<ViewStyle>;
};

export function IconButton({ icon, label, onPress, variant = 'glass', size = 48, isDisabled, style }: Props) {
  const styles = useStyles();
  const shape = [styles.button, { width: size, height: size, borderRadius: size / 2 }];
  const content = (
    <Icon
      of={icon}
      color={variant === 'primary' ? 'onPrimary' : variant === 'plain' ? 'textMuted' : 'text'}
      strokeWidth={variant === 'primary' ? 2.8 : 2.2}
    />
  );
  return (
    <Touchable
      accessibilityLabel={label}
      accessibilityState={{ disabled: isDisabled }}
      disabled={isDisabled}
      onPress={onPress}
      style={[variant !== 'glass' && [shape, styles[variant]], isDisabled && styles.disabled, style]}
    >
      {variant === 'glass' ? (
        <Glass isInteractive style={shape}>
          {content}
        </Glass>
      ) : (
        content
      )}
    </Touchable>
  );
}

const useStyles = createStyles((colors) => ({
  button: { alignItems: 'center', justifyContent: 'center' },
  primary: { backgroundColor: colors.primary, boxShadow: 'inset 0 1px 1px #ffffff80' },
  quiet: { backgroundColor: colors.overlay },
  plain: {},
  disabled: { opacity: 0.4 },
}));
