import type { LucideIcon } from 'lucide-react-native';
import { ActivityIndicator, Platform, View, type StyleProp, type ViewStyle } from 'react-native';
import { Glass } from '@/components/ui/glass';
import { Icon } from '@/components/ui/icon';
import { Text } from '@/components/ui/text';
import { Touchable } from '@/components/ui/touchable';
import { radius } from '@/constants/layout';
import { createStyles, useColors } from '@/hooks/use-styles';

type Props = {
  title: string;
  onPress: () => void;
  icon?: LucideIcon;
  /** One `primary` on a screen. `glass` only above the content. */
  variant?: 'primary' | 'secondary' | 'glass' | 'link';
  isLoading?: boolean;
  isDisabled?: boolean;
  accessibilityLabel?: string;
  style?: StyleProp<ViewStyle>;
};

export function Button({ title, onPress, icon, variant = 'primary', isLoading, isDisabled, style, ...props }: Props) {
  const styles = useStyles();
  const colors = useColors();
  const color = variant === 'primary' ? 'onPrimary' : variant === 'link' ? 'accent' : 'text';
  const isOff = isLoading || isDisabled;

  const content = (
    <>
      <View style={[styles.content, isLoading && styles.hidden]}>
        {icon && <Icon of={icon} color={color} />}
        <Text variant={variant === 'primary' ? 'heading' : 'strong'} color={color} style={styles.title}>
          {title}
        </Text>
      </View>
      {isLoading && <ActivityIndicator color={colors[color]} style={styles.spinner} />}
    </>
  );
  return (
    <Touchable
      accessibilityLabel={title}
      {...props}
      accessibilityState={{ disabled: isOff, busy: isLoading }}
      disabled={isOff}
      onPress={onPress}
      style={[variant !== 'glass' && [styles.button, styles[variant]], isDisabled && styles.disabled, style]}
    >
      {variant === 'glass' ? (
        <Glass isInteractive style={[styles.button, styles.glass]}>
          {content}
        </Glass>
      ) : (
        content
      )}
    </Touchable>
  );
}

const useStyles = createStyles((colors) => ({
  button: { minHeight: 48, borderRadius: radius.pill, borderCurve: 'continuous', justifyContent: 'center' },
  primary: {
    minHeight: 56,
    borderRadius: Platform.OS === 'android' ? 18 : radius.pill,
    paddingHorizontal: 22,
    paddingVertical: 8,
    backgroundColor: colors.primary,
    boxShadow: 'inset 0 1px 1px #ffffff80, 0 6px 20px #a44a0c33',
  },
  secondary: { paddingHorizontal: 18, paddingVertical: 6, backgroundColor: colors.fill },
  glass: { minHeight: 56, paddingHorizontal: 18, paddingVertical: 8 },
  link: { paddingHorizontal: 4 },
  content: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10 },
  title: { flexShrink: 1, textAlign: 'center' },
  hidden: { opacity: 0 },
  spinner: { position: 'absolute', alignSelf: 'center' },
  disabled: { opacity: 0.5 },
}));
