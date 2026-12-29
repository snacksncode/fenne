import { useEffect, useRef, useState } from 'react';
import type { TextInputProps } from 'react-native';
import type { SharedValue } from 'react-native-reanimated';
import { Transformer, TransformerTextInput, type TransformerTextInputInstance } from 'react-native-transformer-text-input';

/** The Polish keyboard has a comma where numbers in the app have a dot. Only the first one counts. */
const withDot = (value: string) => {
  'worklet';
  const [whole, ...parts] = value.replace(/,/g, '.').split('.');
  return parts.length > 0 ? `${whole}.${parts.join('')}` : whole!;
};

type Props = Pick<TextInputProps, 'autoFocus' | 'maxFontSizeMultiplier' | 'onBlur' | 'onSubmitEditing' | 'selectionColor' | 'cursorColor' | 'selectionHandleColor' | 'style'> & {
  value: string;
  /** What is drawn in the field, known in the same frame, for what moves together with it. */
  drawn: SharedValue<string>;
  onChangeText: (text: string) => void;
};

/**
 * For writing a number. The first digit takes the place of the old number. The comma becomes a dot before it is drawn,
 * which `value` of a `TextInput` does a moment later.
 */
export function NumberField({ value, drawn, onChangeText, ...props }: Props) {
  const field = useRef<TransformerTextInputInstance>(null);
  const [first] = useState(value);
  const [transformer] = useState(() => new Transformer(({ value }) => {
    'worklet';
    const next = withDot(value);
    drawn.set(next);
    return { value: next };
  }));
  /** What stands in the field. */
  const written = useRef(value);
  // Something else has changed it, such as a button next to it.
  useEffect(() => {
    if (value === written.current) return;
    written.current = value;
    field.current?.update({ value });
  }, [value]);
  return (
    <TransformerTextInput
      ref={field}
      transformer={transformer}
      keyboardType="decimal-pad"
      defaultValue={first}
      // `selectTextOnFocus` does nothing together with `autoFocus`.
      onFocus={() => requestAnimationFrame(() => field.current?.update({ value: written.current, selection: { start: 0, end: written.current.length }, transform: false }))}
      onChangeText={(text) => {
        if (text === written.current) return;
        written.current = text;
        onChangeText(text);
      }}
      {...props}
    />
  );
}
