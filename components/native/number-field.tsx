import { useEffect, useRef, useState } from 'react';
import type { TextInputProps } from 'react-native';
import type { SharedValue } from 'react-native-reanimated';
import { Transformer, TransformerTextInput, type TransformerTextInputInstance } from 'react-native-transformer-text-input';

const withDot = (value: string) => {
  'worklet';
  const [whole, ...parts] = value.replace(/,/g, '.').split('.');
  return parts.length > 0 ? `${whole}.${parts.join('')}` : whole!;
};

type Props = Pick<TextInputProps, 'autoFocus' | 'maxFontSizeMultiplier' | 'onBlur' | 'onSubmitEditing' | 'selectionColor' | 'cursorColor' | 'selectionHandleColor' | 'style'> & {
  value: string;
  drawn: SharedValue<string>;
  onChangeText: (text: string) => void;
};

export function NumberField({ value, drawn, onChangeText, ...props }: Props) {
  const field = useRef<TransformerTextInputInstance>(null);
  const [first] = useState(value);
  const [transformer] = useState(() => new Transformer(({ value }) => {
    'worklet';
    const next = withDot(value);
    drawn.set(next);
    return { value: next };
  }));
  const written = useRef(value);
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
