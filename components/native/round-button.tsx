import { ActivityIndicator, View } from 'react-native';
import { SystemIcon, type IconName } from '@/components/native/system-icon';
import { Touch } from '@/components/native/touch';
import { Glass } from '@/components/ui/glass';
import { BAR_HEIGHT } from '@/constants/design';
import { createStyles, useColors } from '@/hooks/use-styles';
import { haptics } from '@/lib/haptics';

type Props = {
  symbol: IconName;
  label: string;
  /** Orange, the one main thing. Otherwise it is glass. */
  isMain?: boolean;
  isBusy?: boolean;
  isDisabled?: boolean;
  size?: number;
  onPress: () => void;
};

/** Floats above the content: in the corner of a sheet, on a photo, next to the search. */
export function RoundButton({ symbol, label, isMain, isBusy, isDisabled, size = 44, onPress }: Props) {
  const styles = useStyles();
  const colors = useColors();
  const shape = [styles.button, { width: size, height: size, borderRadius: size / 2 }];
  const content = isBusy ? (
    <ActivityIndicator color={isMain ? colors.onPrimary : colors.label} />
  ) : (
    <SystemIcon
      of={symbol}
      size={size === BAR_HEIGHT ? 24 : 21}
      color={isMain ? (isDisabled ? 'labelMuted' : 'onPrimary') : 'label'}
    />
  );
  return (
    <Touch
      accessibilityLabel={label}
      accessibilityState={{ busy: isBusy, disabled: isDisabled }}
      disabled={isBusy || isDisabled}
      hitSlop={4}
      onPress={() => {
        haptics.tap();
        onPress();
      }}
    >
      {isMain ? (
        <View style={[shape, styles.main, isDisabled && styles.muted]}>{content}</View>
      ) : (
        <Glass style={shape}>{content}</Glass>
      )}
    </Touch>
  );
}

const useStyles = createStyles((colors) => ({
  button: { alignItems: 'center', justifyContent: 'center' },
  main: { backgroundColor: colors.primary, boxShadow: '0 2px 10px #4a3e3626' },
  muted: { backgroundColor: colors.control, boxShadow: 'none' },
}));
