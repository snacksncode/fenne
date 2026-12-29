import { Minus, Plus } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue } from 'react-native-reanimated';
import { Glass } from '@/components/native/glass';
import { NumberField } from '@/components/native/number-field';
import { Text } from '@/components/native/text';
import { Touch } from '@/components/native/touch';
import { useAmountWords } from '@/components/products/amounts';
import { FIELD_LINE, inField, numberWidth, type } from '@/constants/design';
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
  /** The number that was there when somebody began to write another one. */
  const [before, setBefore] = useState<string>();
  const isWriting = before !== undefined;
  /** Only what was typed. The buttons forget it but leave the keyboard, so that they do not move from under the finger. */
  const [text, setText] = useState<string>();
  const { write, parts } = useAmountWords();
  const { count, unit } = parts(amount);
  const isLarge = size === 'large';
  const drawn = useSharedValue(count);
  const startWriting = () => {
    if (isWriting) return;
    drawn.set(count);
    setBefore(count);
  };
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
    // Goes ahead of the field, which gets the number only after it is drawn.
    drawn.set(parts(next).count);
    onChange(next, by);
  };
  // Saved with every digit, because a button elsewhere can be pressed before the field is left.
  const typed = (next: string) => {
    setText(next);
    const value = Number(next);
    if (next.trim() && Number.isFinite(value) && (value > 0 || isDraft) && value >= least) onChange({ ...amount, count: Math.min(value, most) });
  };
  const save = () => {
    if (isZero) onChange(now);
    setText(undefined);
    setBefore(undefined);
  };
  const adjustable = {
    accessibilityRole: 'adjustable' as const,
    accessibilityLabel: label,
    accessibilityValue: { text: write(amount) },
    accessibilityActions: [{ name: 'increment' }, { name: 'decrement' }, { name: 'activate' }],
    onAccessibilityAction: ({ nativeEvent }: { nativeEvent: { actionName: string } }) =>
      nativeEvent.actionName === 'activate' ? startWriting() : change(nativeEvent.actionName === 'increment' ? 1 : -1),
  };
  const letters = inField(isLarge ? type.amount : type.headline);
  /** As high as iOS draws it in the field, so that the number does not move when it is being written. */
  const line = { lineHeight: letters.fontSize * FIELD_LINE };
  const em = letters.fontSize * Math.min(useWindowDimensions().fontScale, 1.4);
  // The layout comes a frame after a digit, so while writing it stays as it was. The large number grows to the right and moves its unit by itself, the one in the middle grows to the left and its unit stands.
  const written = text ?? count;
  const place = !isWriting ? count : isLarge || written.length <= before.length + 2 ? before : written;
  const follow = useAnimatedStyle(() => ({ transform: [{ translateX: isLarge ? (numberWidth(drawn.get()) - numberWidth(place)) * em : 0 }] }));
  const after = (
    <Text numberOfLines={1} maxFontSizeMultiplier={1.4} variant={isLarge ? 'title2' : 'headline'} style={isLarge ? { color: c.onSurfaceMuted, paddingBottom: 7.5 } : [line, { color }]}>{unit}</Text>
  );
  const number = (
    <Pressable {...adjustable} onPress={startWriting} style={isLarge ? s.large : s.middle}>
      <View>
        <Text numberOfLines={1} adjustsFontSizeToFit={!isWriting} maxFontSizeMultiplier={1.4} style={[letters, line, { color }, isWriting && s.measure]}>{place}</Text>
        {isWriting && (
          <NumberField
            autoFocus
            maxFontSizeMultiplier={1.4}
            onBlur={save}
            onChangeText={typed}
            onSubmitEditing={save}
            {...caret(c.active)}
            drawn={drawn}
            // Wider than the number, so that it never scrolls.
            style={[letters, s.input, { color }, isLarge ? { left: 0, right: -4 * letters.fontSize } : { right: 0, left: -4 * letters.fontSize, textAlign: 'right' }]}
            value={written}
          />
        )}
      </View>
      {isWriting ? <Animated.View style={follow}>{after}</Animated.View> : after}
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
  measure: { opacity: 0 },
  input: { position: 'absolute', top: 0, bottom: 0, padding: 0 },
});
