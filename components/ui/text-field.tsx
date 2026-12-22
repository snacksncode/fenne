import type { LucideIcon } from 'lucide-react-native';
import { useContext, useEffect, useImperativeHandle, useRef, useState, type ComponentProps } from 'react';
import { TextInput, View, type StyleProp, type TextInputInstance, type ViewStyle } from 'react-native';
import { Icon } from '@/components/ui/icon';
import { Text } from '@/components/ui/text';
import { createStyles, useColors } from '@/hooks/use-styles';
import { SheetPresentedContext } from '@/lib/sheet-context';

type Props = Omit<ComponentProps<typeof TextInput>, 'style'> & {
  /** Also read by the screen reader. A field without it needs an `accessibilityLabel`. */
  label?: string;
  error?: string | null;
  icon?: LucideIcon;
  /** A unit after the value, e.g. "g". */
  suffix?: string;
  style?: StyleProp<ViewStyle>;
};

export function TextField({ label, error, icon, suffix, style, ref, autoFocus, onFocus, onBlur, ...props }: Props) {
  const styles = useStyles();
  const colors = useColors();
  const [isFocused, setIsFocused] = useState(false);
  const input = useRef<TextInputInstance>(null);
  useImperativeHandle(ref, () => input.current!);
  const isPresented = useContext(SheetPresentedContext);
  useEffect(() => {
    if (autoFocus && isPresented) input.current?.focus();
  }, [autoFocus, isPresented]);
  return (
    <View style={style}>
      {label && (
        <Text variant="label" color="textMuted" style={styles.label}>
          {label}
        </Text>
      )}
      <View style={[styles.field, isFocused && styles.focused, !!error && styles.wrong]}>
        {icon && <Icon of={icon} color="textMuted" />}
        <TextInput
          ref={input}
          accessibilityLabel={label}
          placeholderTextColor={colors.textMuted}
          selectionColor={colors.accent}
          {...props}
          onFocus={(event) => {
            setIsFocused(true);
            onFocus?.(event);
          }}
          onBlur={(event) => {
            setIsFocused(false);
            onBlur?.(event);
          }}
          style={[styles.input, props.multiline && styles.multiline]}
        />
        {suffix && (
          <Text variant="strong" color="textMuted">
            {suffix}
          </Text>
        )}
      </View>
      {error && (
        <Text variant="detail" color="danger" accessibilityLiveRegion="assertive" style={styles.error}>
          {error}
        </Text>
      )}
    </View>
  );
}

const useStyles = createStyles((colors) => ({
  label: { paddingBottom: 6, paddingHorizontal: 4 },
  field: {
    minHeight: 54,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 16,
    borderRadius: 27,
    borderCurve: 'continuous',
    borderWidth: 2,
    borderColor: 'transparent',
    backgroundColor: colors.fill,
  },
  focused: { borderColor: colors.accent },
  wrong: { borderColor: colors.danger },
  input: {
    flex: 1,
    paddingVertical: 12,
    fontFamily: 'Satoshi-Bold',
    fontSize: 18,
    color: colors.text,
  },
  multiline: { minHeight: 96, textAlignVertical: 'top' },
  error: { paddingTop: 6, paddingHorizontal: 4 },
}));
