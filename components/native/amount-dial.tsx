import { use, useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, TextInput, View, type TextInputInstance } from 'react-native';
import { ErrorLine } from '@/components/native/error-line';
import { SystemIcon } from '@/components/native/system-icon';
import { Text } from '@/components/native/text';
import { Touch } from '@/components/native/touch';
import { amountText, parseAmount } from '@/components/products/amounts';
import { MARGIN, inField, type } from '@/constants/design';
import { createStyles, useColors } from '@/hooks/use-styles';
import { haptics } from '@/lib/haptics';
import { SheetPresentedContext } from '@/lib/sheet-context';

type Props = {
  /** For the screen reader. */
  label: string;
  /** Empty when nobody knows it. */
  value: number | null;
  /** Next to the number, e.g. "g". */
  unit: string;
  /** What one touch adds. Without it the number can only be typed. */
  step?: number;
  /** Under the number, e.g. that it is in the freezer. */
  detail?: string;
  /** Under everything. */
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
  detail,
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
    // Also after a wrong number.
    const steps = (latest.current.shown || 0) / step;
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
  const text = amountText(shown, i18n.language);
  // No question mark and no zero: only words, until it is touched.
  const [isWriting, setIsWriting] = useState(false);
  const isUnknown = shown === null && typed === null && !isWriting;
  return (
    <>
      <View style={styles.dial}>
        {hasButtons && (
          <StepButton
            symbol="less"
            label={`${label}: ${t('less')}`}
            isOff={(shown ?? 0) <= min}
            onStep={() => move(-1)}
          />
        )}
        <View style={styles.middle}>
          <Pressable accessible={false} onPress={() => field.current?.focus()} style={styles.amount}>
            <TextInput
              ref={field}
              accessibilityLabel={`${label}, ${unit}`}
              // Touched, the number stays only as a placeholder, so the first digit takes its place.
              value={typed ?? (isWriting ? '' : text)}
              placeholder={text}
              placeholderTextColor={colors.label}
              onChangeText={(next) => {
                setTyped(next);
                onType?.(readAmount(next));
              }}
              onFocus={() => setIsWriting(true)}
              onBlur={() => setIsWriting(false)}
              onEndEditing={finish}
              keyboardType="decimal-pad"
              selectionColor={colors.primary}
              maxFontSizeMultiplier={1.5}
              style={[styles.number, (typed ?? text).length > 6 && styles.long, (typed ?? text).length > 9 && styles.longest, isUnknown && styles.empty]}
            />
            <Text variant="body" color="labelMuted" numberOfLines={isUnknown ? 2 : 1} maxFontSizeMultiplier={1.6} style={styles.unit}>
              {isUnknown ? t('write_amount') : unit}
            </Text>
          </Pressable>
          {!!detail && (
            <Text variant="footnote" color="labelMuted" style={styles.detail}>
              {detail}
            </Text>
          )}
        </View>
        {hasButtons && <StepButton symbol="add" label={`${label}: ${t('more')}`} onStep={() => move(1)} />}
      </View>
      {!!error && (
        <ErrorLine isLarge style={styles.error}>
          {error}
        </ErrorLine>
      )}
    </>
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
        <SystemIcon isFixed of={symbol} size={24} />
      </View>
    </Touch>
  );
}

const PATIENCE = 700;
const BUTTON = 48;
const useStyles = createStyles((colors) => ({
  dial: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingTop: 20,
    paddingBottom: 4,
    paddingHorizontal: MARGIN,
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
  middle: { flex: 1, minHeight: 64, justifyContent: 'center', gap: 4 },
  amount: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'center', gap: 6 },
  number: { ...inField(type.amount), minWidth: 28, flexShrink: 1, padding: 0, textAlign: 'right', color: colors.label },
  // Still whole between the buttons.
  long: { fontSize: type.title.fontSize },
  longest: { fontSize: type.title2.fontSize },
  // Empty, over the words, to be touched and found by the screen reader.
  empty: { ...StyleSheet.absoluteFill },
  detail: { textAlign: 'center' },
  unit: { flexShrink: 1 },
  error: { justifyContent: 'center', paddingHorizontal: MARGIN },
}));
