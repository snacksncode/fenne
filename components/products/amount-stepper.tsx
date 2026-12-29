import { Minus, Plus } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';
import { Glass } from '@/components/native/glass';
import { Text } from '@/components/native/text';
import { Touch } from '@/components/native/touch';
import { useAmountWords } from '@/components/products/amounts';
import { inField, type } from '@/constants/design';
import { useColors } from '@/hooks/use-styles';
import { type Amount, stepped } from '@/lib/amount';
import { caret } from '@/lib/caret';
import { haptics } from '@/lib/haptics';

type Props = {
  amount: Amount;
  /** `by` when it was one of the buttons. */
  onChange: (amount: Amount, by?: 1 | -1) => void;
  /** For a screen reader: whose amount it is. */
  label: string;
  /** `large` is the one number of a sheet, on the left with the buttons on the right. `row` is a pill with the number between the buttons. */
  size?: 'large' | 'row';
  /** In a row only what will be bought is orange. The large number always is, like the pill that opened it. */
  isBuying?: boolean;
  /** The lowest amount. */
  least?: number;
  most?: number;
  /** Nothing is saved before another button is pressed, so a zero counts as soon as it is written. */
  isDraft?: boolean;
};

/** The only way to change an amount. The buttons go by a round step, and a touch of the number writes it. */
export function AmountStepper({ amount, onChange, label, size = 'row', isBuying, least = 0, most = Infinity, isDraft }: Props) {
  const c = useColors();
  const [isWriting, setIsWriting] = useState(false);
  /** Only what was typed. The buttons forget it but leave the keyboard, so that they do not move from under the finger. */
  const [text, setText] = useState<string>();
  const { write, parts } = useAmountWords();
  const { count, unit } = parts(amount);
  const isLarge = size === 'large';
  const color = isBuying ? c.accent : isLarge ? c.onSurface : c.onControl;
  // A zero may be the beginning of 0.5, so it is saved only at the end.
  const isZero = least === 0 && !!text?.trim() && Number(text) === 0;
  const now = isZero ? { ...amount, count: 0 } : amount;
  const nextOf = (by: 1 | -1) => {
    const next = stepped(now, by);
    // The buttons stop at one step, a smaller amount can only be written.
    const lowest = least > 0 ? Math.max(least, Math.min(now.count, stepped({ ...amount, count: 0 }, 1).count)) : 0;
    return { ...next, count: Math.min(most, Math.max(lowest, next.count)) };
  };
  const change = (by: 1 | -1) => {
    const next = nextOf(by);
    if (next.count === now.count) return;
    haptics.select();
    setText(undefined);
    onChange(next, by);
  };
  // Saved with every digit, because a button elsewhere can be pressed before the field is left.
  const typed = (written: string) => {
    // The Polish keyboard has a comma there.
    const next = written.replace(',', '.');
    setText(next);
    const value = Number(next);
    if (next.trim() && Number.isFinite(value) && (value > 0 || isDraft) && value >= least) onChange({ ...amount, count: Math.min(value, most) });
  };
  const save = () => {
    if (isZero) onChange(now);
    setText(undefined);
    setIsWriting(false);
  };
  const adjustable = {
    accessibilityRole: 'adjustable' as const,
    accessibilityLabel: label,
    accessibilityValue: { text: write(amount) },
    accessibilityActions: [{ name: 'increment' }, { name: 'decrement' }, { name: 'activate' }],
    onAccessibilityAction: ({ nativeEvent }: { nativeEvent: { actionName: string } }) =>
      nativeEvent.actionName === 'activate' ? setIsWriting(true) : change(nativeEvent.actionName === 'increment' ? 1 : -1),
  };
  const letters = isLarge ? type.amount : type.headline;
  const number = (
    <Pressable {...adjustable} onPress={() => setIsWriting(true)} style={isLarge ? s.large : s.middle}>
      {!isWriting ? (
        <Text numberOfLines={1} adjustsFontSizeToFit maxFontSizeMultiplier={1.4} style={[letters, { color }]}>{count}</Text>
      ) : (
        <TextInput
          autoFocus
          selectTextOnFocus
          keyboardType="decimal-pad"
          maxFontSizeMultiplier={1.4}
          onBlur={save}
          onChangeText={typed}
          onSubmitEditing={save}
          {...caret(c.active)}
          style={[inField(letters), s.input, { color }]}
          value={text ?? count}
        />
      )}
      <Text numberOfLines={1} maxFontSizeMultiplier={1.4} variant={isLarge ? 'title2' : 'headline'} style={{ color: isLarge ? c.onSurfaceMuted : color, paddingBottom: isLarge ? 4 : 0 }}>{unit}</Text>
    </Pressable>
  );
  const button = (by: 1 | -1) => {
    const Icon = by > 0 ? Plus : Minus;
    const isOff = nextOf(by).count === now.count;
    return (
      <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
        <Touch disabled={isOff} onPress={() => change(by)} style={[s.button, { height: isLarge ? 56 : 48, width: isLarge ? 60 : 48 }]}>
          <Icon size={isLarge ? 26 : 22} color={isOff ? c.onSurfaceFaint : c.onControl} strokeWidth={2.4} opacity={isOff ? 0.5 : 1} />
        </Touch>
      </View>
    );
  };
  if (isLarge)
    return (
      <View style={s.row}>
        {number}
        <Glass isAlive style={[s.buttons, { borderRadius: 28 }]}>
          {button(-1)}
          <View style={{ width: 1, height: 24, backgroundColor: c.outline }} />
          {button(1)}
        </Glass>
      </View>
    );
  return (
    <Glass isAlive style={[s.buttons, { borderRadius: 24 }]}>
      {button(-1)}
      {number}
      {button(1)}
    </Glass>
  );
}

const s = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  buttons: { flexDirection: 'row', alignItems: 'center' },
  button: { alignItems: 'center', justifyContent: 'center' },
  middle: { flexGrow: 1, minWidth: 76, minHeight: 48, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 5 },
  large: { flex: 1, minHeight: 62, flexDirection: 'row', alignItems: 'flex-end', gap: 8 },
  input: { padding: 0, minWidth: 24 },
});
