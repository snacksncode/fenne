import { use, useContext, useEffect, useImperativeHandle, useRef, type ComponentProps } from 'react';
import { TextInput, View, type TextInputInstance } from 'react-native';
import { INSET, PlaceContext, RowFrame } from '@/components/native/section';
import { Text } from '@/components/native/text';
import { CARD_RADIUS, MARGIN, rowHeight, type } from '@/constants/design';
import { createStyles, SurfaceContext, useColors } from '@/hooks/use-styles';
import { SheetPresentedContext } from '@/lib/sheet-context';

type Props = Omit<ComponentProps<typeof TextInput>, 'style'> & {
  /** For the screen reader. The title of the sheet says it to everybody else. */
  accessibilityLabel: string;
  /** Before the value, when a card has more than one field. */
  label?: string;
  /** After the value, e.g. "g". */
  suffix?: string;
  error?: string | null;
  /** Also in a sheet without a box, for a field between other rows. */
  isOpen?: boolean;
};

/** A row for writing in. In a sheet it has a box of its own, because nothing else says that one can write there. */
export function Field({ label, suffix, error, isOpen, ref, autoFocus, ...props }: Props) {
  const styles = useStyles();
  const colors = useColors();
  const input = useRef<TextInputInstance>(null);
  useImperativeHandle(ref, () => input.current!);
  const isPresented = useContext(SheetPresentedContext);
  useEffect(() => {
    if (autoFocus && isPresented) input.current?.focus();
  }, [autoFocus, isPresented]);
  const isBox = use(SurfaceContext) === 'sheet' && !isOpen;
  const { isLast } = use(PlaceContext);
  const field = (
    <>
      <View style={[styles.field, isBox && styles.inBox]}>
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
        <Text
          variant="footnote"
          color="destructive"
          accessibilityLiveRegion="assertive"
          style={[styles.error, isBox && styles.inBox]}
        >
          {error}
        </Text>
      )}
    </>
  );
  if (isBox) return <View style={[styles.box, !isLast && styles.apart]}>{field}</View>;
  return <RowFrame>{field}</RowFrame>;
}

const { lineHeight: _, ...font } = type.body;
const useStyles = createStyles((colors) => ({
  box: { marginHorizontal: MARGIN, borderRadius: CARD_RADIUS, borderCurve: 'continuous', overflow: 'hidden' },
  apart: { marginBottom: 8 },
  field: {
    minHeight: rowHeight.list,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: INSET,
    backgroundColor: colors.cell,
  },
  inBox: { paddingHorizontal: 16, backgroundColor: colors.control },
  input: { ...font, flex: 1, minHeight: rowHeight.list, paddingVertical: 12, color: colors.label },
  right: { textAlign: 'right' },
  error: { paddingBottom: 10, paddingHorizontal: INSET, backgroundColor: colors.cell },
}));
