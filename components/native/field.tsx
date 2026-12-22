import { useContext, useEffect, useImperativeHandle, useRef, type ComponentProps } from 'react';
import { StyleSheet, TextInput, View, type TextInputInstance } from 'react-native';
import { INSET, CELL_RADIUS, PlaceContext } from '@/components/native/section';
import { Text } from '@/components/native/text';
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
  const { isFirst, isLast } = useContext(PlaceContext);
  const input = useRef<TextInputInstance>(null);
  useImperativeHandle(ref, () => input.current!);
  const isPresented = useContext(SheetPresentedContext);
  useEffect(() => {
    if (autoFocus && isPresented) input.current?.focus();
  }, [autoFocus, isPresented]);
  return (
    <>
      <View style={[styles.field, isFirst && styles.first, isLast && styles.last]}>
        {label && <Text>{label}</Text>}
        <TextInput
          ref={input}
          placeholderTextColor={colors.labelFaint}
          selectionColor={colors.primary}
          {...props}
          style={[styles.input, !!label && styles.right]}
        />
        {suffix && <Text color="labelMuted">{suffix}</Text>}
        {!isLast && <View style={styles.line} />}
      </View>
      {error && (
        <Text variant="footnote" color="destructive" accessibilityLiveRegion="assertive" style={styles.error}>
          {error}
        </Text>
      )}
    </>
  );
}

const useStyles = createStyles((colors) => ({
  field: {
    minHeight: 53,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginHorizontal: INSET,
    paddingHorizontal: INSET,
    borderCurve: 'continuous',
    backgroundColor: colors.cell,
  },
  first: { borderTopLeftRadius: CELL_RADIUS, borderTopRightRadius: CELL_RADIUS },
  last: { borderBottomLeftRadius: CELL_RADIUS, borderBottomRightRadius: CELL_RADIUS },
  input: { flex: 1, minHeight: 53, paddingVertical: 12, fontSize: 17, color: colors.label },
  right: { textAlign: 'right' },
  line: { position: 'absolute', left: INSET, right: INSET, bottom: 0, height: StyleSheet.hairlineWidth * 2, backgroundColor: colors.separator },
  error: { paddingTop: 8, paddingHorizontal: INSET * 2 },
}));
