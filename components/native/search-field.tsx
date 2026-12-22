import type { Ref } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, TextInput, type TextInputInstance } from 'react-native';
import { INSET } from '@/components/native/section';
import { SystemIcon } from '@/components/native/system-icon';
import { Glass } from '@/components/ui/glass';
import { createStyles, useColors } from '@/hooks/use-styles';

type Props = {
  ref?: Ref<TextInputInstance>;
  placeholder: string;
  value: string;
  onChange: (value: string) => void;
  /** The key on the keyboard. The keyboard stays open. */
  onSubmit?: () => void;
};

/** Searching in a window. The system's field would add its own cross next to the one that closes the window. */
export function SearchField({ ref, placeholder, value, onChange, onSubmit }: Props) {
  const { t } = useTranslation('common');
  const styles = useStyles();
  const colors = useColors();
  return (
    <Glass style={styles.field}>
      <SystemIcon of="search" size={18} color="labelMuted" />
      <TextInput
        ref={ref}
        accessibilityRole="search"
        accessibilityLabel={placeholder}
        placeholder={placeholder}
        placeholderTextColor={colors.labelMuted}
        selectionColor={colors.primary}
        value={value}
        onChangeText={onChange}
        autoCapitalize="none"
        returnKeyType="search"
        submitBehavior="submit"
        onSubmitEditing={onSubmit}
        style={styles.input}
      />
      {!!value && (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('clear')}
          onPress={() => onChange('')}
          style={styles.clear}
        >
          <SystemIcon of="clear" size={18} color="labelMuted" />
        </Pressable>
      )}
    </Glass>
  );
}

const useStyles = createStyles((colors) => ({
  field: {
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginHorizontal: INSET,
    marginTop: 4,
    marginBottom: 8,
    paddingLeft: 14,
    borderRadius: 22,
  },
  input: { flex: 1, paddingVertical: 10, paddingRight: 14, fontSize: 17, color: colors.label },
  clear: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
}));
