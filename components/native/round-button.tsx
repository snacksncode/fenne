import { ActivityIndicator, View } from 'react-native';
import { SystemIcon, type IconName } from '@/components/native/system-icon';
import { Touch } from '@/components/native/touch';
import { useOnce } from '@/components/native/use-once';
import { Glass } from '@/components/native/glass';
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
  /** With a promise, other touches are ignored until it ends. */
  onPress: () => unknown;
};

/** Floats above the content: in the corner of a sheet, on a photo, next to the search. */
export function RoundButton({ symbol, label, isMain, isBusy, isDisabled, size = 44, onPress }: Props) {
  const styles = useStyles();
  const colors = useColors();
  const press = useOnce(() => {
    haptics.tap();
    return onPress();
  });
  const shape = [styles.button, { width: size, height: size, borderRadius: size / 2 }];
  const content = isBusy ? (
    <ActivityIndicator color={isMain ? colors.onPrimary : colors.label} />
  ) : (
    <SystemIcon of={symbol} isFixed size={22} color={isMain ? (isDisabled ? 'onPrimaryOff' : 'onPrimary') : 'label'} />
  );
  return (
    <Touch
      accessibilityLabel={label}
      accessibilityState={{ busy: isBusy, disabled: isDisabled }}
      disabled={isBusy || isDisabled}
      hitSlop={4}
      onPress={press}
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
  muted: { backgroundColor: colors.primaryOff, boxShadow: 'none' },
}));
