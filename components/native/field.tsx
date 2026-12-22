import { useContext, useEffect, useImperativeHandle, useRef, type ComponentProps } from 'react';
import { TextInput, View, type TextInputInstance } from 'react-native';
import { INSET, RowFrame } from '@/components/native/section';
import { Text } from '@/components/native/text';
import { rowHeight, type } from '@/constants/design';
import { createStyles, useColors } from '@/hooks/use-styles';
import { SheetPresentedContext } from '@/lib/sheet-context';

type Props = Omit<ComponentProps<typeof TextInput>, 'style'> & {
  /** For the screen reader. The title of the sheet says it to everybody else. */
  accessibilityLabel: string;
  /** Before the value, when a card has more than one field. */
  label?: string;
  /** After the value, e.g. "g". */
  suffix?: string;
  error?: string | null;
};

/** A row for writing in. */
export function Field({ label, suffix, error, ref, autoFocus, ...props }: Props) {
  const styles = useStyles();
  const colors = useColors();
  const input = useRef<TextInputInstance>(null);
  useImperativeHandle(ref, () => input.current!);
  const isPresented = useContext(SheetPresentedContext);
  useEffect(() => {
    if (autoFocus && isPresented) input.current?.focus();
  }, [autoFocus, isPresented]);
  return (
    <RowFrame>
      <View style={styles.field}>
        {label && <Text variant="headline">{label}</Text>}
        <TextInput
          ref={input}
          placeholderTextColor={colors.labelMuted}
          selectionColor={colors.primary}
          {...props}
          style={[styles.input, !!label && styles.right]}
        />
        {suffix && (
          <Text variant="subheadline" color="labelMuted">
            {suffix}
          </Text>
        )}
      </View>
      {error && (
        <Text variant="footnote" color="destructive" accessibilityLiveRegion="assertive" style={styles.error}>
          {error}
        </Text>
      )}
    </RowFrame>
  );
}

const { lineHeight: _, ...font } = type.body;
const useStyles = createStyles((colors) => ({
  field: {
    minHeight: rowHeight.list,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: INSET,
    backgroundColor: colors.cell,
  },
  input: { ...font, flex: 1, minHeight: rowHeight.list, paddingVertical: 12, color: colors.label },
  right: { textAlign: 'right' },
  error: { paddingBottom: 10, paddingHorizontal: INSET, backgroundColor: colors.cell },
}));
