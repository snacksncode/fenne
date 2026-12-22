import { use, useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, TextInput, View, type TextInputInstance } from 'react-native';
import { SystemIcon } from '@/components/native/system-icon';
import { Text } from '@/components/native/text';
import { Touch } from '@/components/native/touch';
import { amountText, parseAmount } from '@/components/products/amounts';
import { MARGIN, type } from '@/constants/design';
import { createStyles, useColors } from '@/hooks/use-styles';
import { haptics } from '@/lib/haptics';
import { SheetPresentedContext } from '@/lib/sheet-context';

type Props = {
  /** For the screen reader. */
  label: string;
  /** Empty when nobody knows it. */
  value: number | null;
  /** Under the number, e.g. "g". */
  unit: string;
  /** What one touch adds. Without it the number can only be typed. */
  step?: number;
  /** Instead of the unit. */
  error?: string | null;
  autoFocus?: boolean;
  min?: number;
  /** After typing, and after the last of a few quick steps when `isPatient`. */
  onChange: (value: number) => void;
  /** Every change is saved for good, so quick steps become one. */
  isPatient?: boolean;
  /** With every letter, for a sheet that saves with its check. Empty for no number, `NaN` for a wrong one. */
  onType?: (value: number | null) => void;
};

/** A large number that can be typed, between a minus and a plus. Holding one of them keeps going. */
export function AmountDial({
  label,
  value,
  unit,
  step,
  min = 0,
  onChange,
  isPatient,
  onType,
  error,
  autoFocus,
}: Props) {
  const { t, i18n } = useTranslation();
  const styles = useStyles();
  const colors = useColors();
  const field = useRef<TextInputInstance>(null);
  const isPresented = use(SheetPresentedContext);
  useEffect(() => {
    if (autoFocus && isPresented) field.current?.focus();
  }, [autoFocus, isPresented]);
  /** Only while it is being typed. */
  const [typed, setTyped] = useState<string | null>(null);
  // Another unit was chosen, for which the number means nothing.
  if (onType && typed !== null && !Object.is(readAmount(typed), value)) setTyped(null);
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
  // "Nie ma" right after a plus: what was stepped to does not count any more.
  useEffect(() => {
    if (waiting.current) clearTimeout(waiting.current.timer);
    waiting.current = null;
  }, [value]);
  const settle = () => {
    if (!waiting.current) return;
    clearTimeout(waiting.current.timer);
    const { to } = waiting.current;
    waiting.current = null;
    latest.current.onChange(to);
  };
  useEffect(() => () => settle(), []);

  const change = (to: number) => {
    latest.current.shown = to;
    if (!isPatient) return onChange(to);
    setAhead({ from: value, to });
    if (waiting.current) clearTimeout(waiting.current.timer);
    waiting.current = { to, timer: setTimeout(settle, PATIENCE) };
  };
  const move = (direction: -1 | 1) => {
    if (!step) return;
    const steps = (latest.current.shown ?? 0) / step;
    const next = direction > 0 ? Math.floor(steps + 0.001) + 1 : Math.ceil(steps - 0.001) - 1;
    const to = Math.max(next * step, min);
    if (to === latest.current.shown) return;
    haptics.select();
    setTyped(null);
    change(to);
  };
  const finish = () => {
    const amount = typed === null ? null : readAmount(typed);
    // A wrong number stays, so that it can be corrected.
    if (Number.isNaN(amount) && onType) return;
    setTyped(null);
    if (amount !== null && amount >= min && amount !== shown) onChange(amount);
  };

  const hasButtons = step !== undefined;
  const text = typed ?? amountText(shown, i18n.language);
  const isUnknown = shown === null && typed === null;
  return (
    <View style={styles.dial}>
      {hasButtons && (
        <StepButton
          symbol="less"
          label={`${label}: ${t('less')}`}
          isOff={(shown ?? 0) <= min}
          onStep={() => move(-1)}
        />
      )}
      <Pressable accessible={false} onPress={() => field.current?.focus()} style={styles.amount}>
        <TextInput
          ref={field}
          accessibilityLabel={`${label}, ${unit}`}
          value={text}
          onChangeText={(next) => {
            setTyped(next);
            onType?.(readAmount(next));
          }}
          onEndEditing={finish}
          keyboardType="decimal-pad"
          placeholder="?"
          placeholderTextColor={colors.labelFaint}
          selectTextOnFocus
          selectionColor={colors.primary}
          maxFontSizeMultiplier={1.2}
          style={[styles.number, text.length > 4 && styles.long]}
        />
        <Text
          variant={error ? 'subheadline' : 'body'}
          color={error ? 'destructive' : isUnknown ? 'tint' : 'labelMuted'}
          accessibilityLiveRegion={error ? 'assertive' : 'none'}
          maxFontSizeMultiplier={1.6}
          style={styles.unit}
        >
          {error || (isUnknown ? t('write_amount') : unit)}
        </Text>
      </Pressable>
      {hasButtons && <StepButton symbol="add" label={`${label}: ${t('more')}`} onStep={() => move(1)} />}
    </View>
  );
}

/** Empty for no number, `NaN` for a wrong one. */
const readAmount = (text: string) => (text.trim() ? (parseAmount(text) ?? NaN) : null);

type StepProps = { symbol: 'less' | 'add'; label: string; isOff?: boolean; onStep: () => void };

function StepButton({ symbol, label, isOff, onStep }: StepProps) {
  const styles = useStyles();
  const holding = useRef<ReturnType<typeof setInterval>>(undefined);
  // A button that has just been turned off does not hear the finger go up.
  useEffect(() => {
    if (isOff) clearInterval(holding.current);
    return () => clearInterval(holding.current);
  }, [isOff]);
  return (
    <Touch
      accessibilityLabel={label}
      accessibilityState={{ disabled: isOff }}
      disabled={isOff}
      hitSlop={8}
      onPress={onStep}
      onLongPress={() => {
        clearInterval(holding.current);
        holding.current = setInterval(onStep, 110);
      }}
      onPressOut={() => clearInterval(holding.current)}
      style={styles.button}
    >
      <View style={isOff && styles.off}>
        <SystemIcon of={symbol} size={26} />
      </View>
    </Touch>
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
