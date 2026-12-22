import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, TextInput, View, type TextInputInstance } from 'react-native';
import { SystemIcon } from '@/components/native/system-icon';
import { Text } from '@/components/native/text';
import { Touch } from '@/components/native/touch';
import { amountText, parseAmount } from '@/components/products/amounts';
import { MARGIN, type } from '@/constants/design';
import { createStyles, useColors } from '@/hooks/use-styles';
import { haptics } from '@/lib/haptics';

type Props = {
  /** For the screen reader. */
  label: string;
  /** Empty when nobody knows it. */
  value: number | null;
  /** Under the number, e.g. "g". */
  unit: string;
  step: number;
  min?: number;
  /** After typing, and after the last of a few quick steps when `isPatient`. */
  onChange: (value: number) => void;
  /** Every change is saved for good, so quick steps become one. */
  isPatient?: boolean;
  /** With every letter, for a sheet that saves with its check. Empty for no number, `NaN` for a wrong one. */
  onType?: (value: number | null) => void;
};

/** A large number that can be typed, between a minus and a plus. Holding one of them keeps going. */
export function AmountDial({ label, value, unit, step, min = 0, onChange, isPatient, onType }: Props) {
  const { t, i18n } = useTranslation();
  const styles = useStyles();
  const colors = useColors();
  const field = useRef<TextInputInstance>(null);
  /** Only while it is being typed. */
  const [typed, setTyped] = useState<string | null>(null);
  /** Stepped to, but not yet in `value`. */
  const [ahead, setAhead] = useState<{ from: number | null; to: number } | null>(null);
  if (ahead && ahead.from !== value) setAhead(null);
  const shown = ahead && ahead.from === value ? ahead.to : value;

  // What a timer needs from the last render.
  const latest = useRef({ shown, onChange });
  useEffect(() => {
    latest.current = { shown, onChange };
  });
  const waiting = useRef<{ timer: ReturnType<typeof setTimeout>; to: number } | null>(null);
  const settle = () => {
    if (!waiting.current) return;
    clearTimeout(waiting.current.timer);
    const { to } = waiting.current;
    waiting.current = null;
    latest.current.onChange(to);
  };
  const holding = useRef<ReturnType<typeof setInterval>>(undefined);
  useEffect(
    () => () => {
      clearInterval(holding.current);
      settle();
    },
    []
  );

  const change = (to: number) => {
    latest.current.shown = to;
    if (!isPatient) return onChange(to);
    setAhead({ from: value, to });
    if (waiting.current) clearTimeout(waiting.current.timer);
    waiting.current = { to, timer: setTimeout(settle, PATIENCE) };
  };
  const move = (direction: -1 | 1) => {
    const steps = (latest.current.shown ?? 0) / step;
    const next = direction > 0 ? Math.floor(steps + 0.001) + 1 : Math.ceil(steps - 0.001) - 1;
    const to = Math.max(next * step, min);
    if (to === latest.current.shown) return clearInterval(holding.current);
    haptics.select();
    setTyped(null);
    change(to);
  };
  const finish = () => {
    const amount = typed === null ? null : parseAmount(typed);
    setTyped(null);
    if (amount !== null && amount >= min && amount !== shown) onChange(amount);
  };

  const button = (symbol: 'less' | 'add', name: string, direction: -1 | 1, isOff: boolean) => (
    <Touch
      accessibilityLabel={name}
      accessibilityState={{ disabled: isOff }}
      disabled={isOff}
      hitSlop={8}
      onPress={() => move(direction)}
      onLongPress={() => {
        clearInterval(holding.current);
        holding.current = setInterval(() => move(direction), 110);
      }}
      onPressOut={() => clearInterval(holding.current)}
      style={styles.button}
    >
      <View style={isOff && styles.off}>
        <SystemIcon of={symbol} size={26} />
      </View>
    </Touch>
  );
  const text = typed ?? amountText(shown, i18n.language);
  const isUnknown = shown === null && typed === null;
  return (
    <View style={styles.dial}>
      {button('less', t('less'), -1, (shown ?? 0) <= min)}
      <Pressable accessible={false} onPress={() => field.current?.focus()} style={styles.amount}>
        <TextInput
          ref={field}
          accessibilityLabel={`${label}, ${unit}`}
          value={text}
          onChangeText={(next) => {
            setTyped(next);
            onType?.(next.trim() ? (parseAmount(next) ?? NaN) : null);
          }}
          onEndEditing={finish}
          keyboardType="decimal-pad"
          placeholder="–"
          placeholderTextColor={colors.labelFaint}
          selectTextOnFocus
          selectionColor={colors.primary}
          maxFontSizeMultiplier={1.2}
          style={[styles.number, text.length > 4 && styles.long]}
        />
        <Text variant="body" color={isUnknown ? 'tint' : 'labelMuted'} maxFontSizeMultiplier={1.6} style={styles.unit}>
          {isUnknown ? t('write_amount') : unit}
        </Text>
      </Pressable>
      {button('add', t('more'), 1, false)}
    </View>
  );
}

const PATIENCE = 700;
const BUTTON = 60;
const { lineHeight: _, ...font } = type.amount;
const useStyles = createStyles((colors) => ({
  dial: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingTop: 20,
    paddingBottom: 8,
    paddingHorizontal: MARGIN + 4,
  },
  button: {
    width: BUTTON,
    height: BUTTON,
    borderRadius: BUTTON / 2,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.control,
  },
  off: { opacity: 0.3 },
  amount: { flex: 1, minHeight: 92, justifyContent: 'center' },
  number: { ...font, height: 64, padding: 0, textAlign: 'center', color: colors.label },
  long: { fontSize: 42, letterSpacing: -1 },
  unit: { textAlign: 'center' },
}));
