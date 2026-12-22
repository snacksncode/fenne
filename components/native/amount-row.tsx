import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, TextInput, View } from 'react-native';
import { INSET, RowFrame } from '@/components/native/section';
import { SystemIcon } from '@/components/native/system-icon';
import { Text } from '@/components/native/text';
import { amountText, parseAmount } from '@/components/products/amounts';
import { type } from '@/constants/design';
import { createStyles, useColors } from '@/hooks/use-styles';
import { haptics } from '@/lib/haptics';

type Props = {
  label: string;
  /** Empty when nobody knows it. */
  value: number | null;
  /** After the number, e.g. "g". */
  unit?: string;
  step: number;
  min?: number;
  /** After each step and after typing. */
  onChange: (value: number) => void;
  /** With every letter, for a sheet that saves with its check. Empty for no number, `NaN` for a wrong one. */
  onType?: (value: number | null) => void;
};

/** A row with a number that can be typed and the system's pair of buttons, less and more. */
export function AmountRow({ label, value, unit, step, min = 0, onChange, onType }: Props) {
  const { t, i18n } = useTranslation();
  const styles = useStyles();
  const colors = useColors();
  /** Only while it is being typed. */
  const [typed, setTyped] = useState<string | null>(null);

  const finish = () => {
    const amount = typed === null ? null : parseAmount(typed);
    setTyped(null);
    if (amount !== null && amount >= min && amount !== value) onChange(amount);
  };
  const less = Math.max((Math.ceil((value ?? 0) / step) - 1) * step, min);
  const more = (Math.floor((value ?? 0) / step) + 1) * step;
  const button = (symbol: 'less' | 'add', name: string, next: number, isOff: boolean) => (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={name}
      accessibilityState={{ disabled: isOff }}
      disabled={isOff}
      onPress={() => {
        haptics.select();
        setTyped(null);
        onChange(next);
      }}
      style={({ pressed }) => [styles.button, pressed && styles.pressed, isOff && styles.off]}
    >
      <SystemIcon of={symbol} size={20} />
    </Pressable>
  );
  return (
    <RowFrame>
      <View style={styles.row}>
        <Text variant="headline" style={styles.label}>
          {label}
        </Text>
        <View style={styles.amount}>
          <TextInput
            accessibilityLabel={unit ? `${label}, ${unit}` : label}
            value={typed ?? amountText(value, i18n.language)}
            onChangeText={(text) => {
              setTyped(text);
              onType?.(text.trim() ? (parseAmount(text) ?? NaN) : null);
            }}
            onEndEditing={finish}
            keyboardType="decimal-pad"
            selectTextOnFocus
            selectionColor={colors.primary}
            style={styles.input}
          />
          {unit && (
            <Text variant="subheadline" color="labelMuted">
              {unit}
            </Text>
          )}
        </View>
        <View style={styles.stepper}>
          {button('less', t('less'), less, (value ?? 0) <= min)}
          <View style={styles.divider} />
          {button('add', t('more'), more, false)}
        </View>
      </View>
    </RowFrame>
  );
}

const { lineHeight: _, ...font } = type.headline;
const useStyles = createStyles((colors) => ({
  row: {
    minHeight: 60,
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: INSET,
    paddingVertical: 8,
    backgroundColor: colors.cell,
  },
  label: { flexGrow: 1 },
  amount: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  input: { ...font, minWidth: 44, minHeight: 44, padding: 0, textAlign: 'right', color: colors.label },
  stepper: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 22,
    borderCurve: 'continuous',
    backgroundColor: colors.control,
    overflow: 'hidden',
  },
  button: { width: 50, minHeight: 44, alignItems: 'center', justifyContent: 'center' },
  pressed: { backgroundColor: colors.cellPressed },
  off: { opacity: 0.3 },
  divider: { width: 1, height: 20, backgroundColor: colors.labelFaint, opacity: 0.4 },
}));
