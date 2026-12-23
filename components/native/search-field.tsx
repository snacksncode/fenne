import type { ComponentProps, Ref } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, TextInput, type StyleProp, type TextInputInstance, type ViewStyle } from 'react-native';
import { SystemIcon, type IconName } from '@/components/native/system-icon';
import { Glass } from '@/components/native/glass';
import { BAR_HEIGHT, inField, type } from '@/constants/design';
import { createStyles, useColors } from '@/hooks/use-styles';

type Props = Pick<ComponentProps<typeof TextInput>, 'placeholder' | 'value' | 'onFocus' | 'onBlur'> & {
  ref?: Ref<TextInputInstance>;
  placeholder: string;
  value: string;
  /** Without it the field is for writing what to add. */
  symbol?: IconName;
  onChange: (value: string) => void;
  /** The key on the keyboard. The keyboard stays open. */
  onSubmit?: () => void;
  style?: StyleProp<ViewStyle>;
};

/** A glass field for searching or for writing what to add. */
export function SearchField({ ref, placeholder, value, symbol, onChange, onSubmit, style, ...props }: Props) {
  const { t } = useTranslation('common');
  const styles = useStyles();
  const colors = useColors();
  return (
    <Glass style={[styles.field, style]}>
      {symbol && <SystemIcon of={symbol} size={20} color="labelMuted" />}
      <TextInput
        {...props}
        ref={ref}
        accessibilityRole="search"
        accessibilityLabel={placeholder}
        placeholder={placeholder}
        placeholderTextColor={colors.labelMuted}
        selectionColor={colors.primary}
        value={value}
        onChangeText={onChange}
        autoCapitalize={onSubmit ? 'sentences' : 'none'}
        returnKeyType={onSubmit ? 'done' : 'search'}
        submitBehavior={onSubmit ? 'submit' : 'blurAndSubmit'}
        onSubmitEditing={onSubmit}
        maxFontSizeMultiplier={1.6}
        style={styles.input}
      />
      {!!value && (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('clear')}
          onPress={() => onChange('')}
          style={styles.clear}
        >
          <SystemIcon of="clear" size={20} color="labelMuted" />
        </Pressable>
      )}
    </Glass>
  );
}

const useStyles = createStyles((colors) => ({
  field: {
    minHeight: BAR_HEIGHT,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingLeft: 18,
    borderRadius: BAR_HEIGHT / 2,
  },
  input: {
    ...inField(type.body),
    flex: 1,
    minHeight: BAR_HEIGHT,
    paddingVertical: 0,
    paddingRight: 16,
    color: colors.label,
  },
  clear: { width: 44, height: 44, marginLeft: -16, alignItems: 'center', justifyContent: 'center' },
}));
