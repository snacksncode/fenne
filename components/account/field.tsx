import type { ComponentProps } from 'react';
import { StyleSheet, TextInput } from 'react-native';
import { inField, type } from '@/constants/design';
import { useColors } from '@/hooks/use-styles';
import { caret } from '@/lib/caret';

/** One line to write in, in a sheet about the account. */
export function Field({ style, ...props }: ComponentProps<typeof TextInput>) {
  const c = useColors();
  return (
    <TextInput
      autoCorrect={false}
      spellCheck={false}
      maxFontSizeMultiplier={1.6}
      placeholderTextColor={c.onSurfaceMuted}
      returnKeyType="default"
      submitBehavior="submit"
      {...caret(c.active)}
      {...props}
      style={[inField(type.headline), s.field, { color: c.onSurface, backgroundColor: c.field, borderColor: c.cardOutline }, style]}
    />
  );
}

const s = StyleSheet.create({
  field: { minHeight: 60, borderWidth: 1, borderRadius: 20, borderCurve: 'continuous', paddingHorizontal: 18, paddingVertical: 12 },
});
