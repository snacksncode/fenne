import { Plus, Search, X } from 'lucide-react-native';
import { useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { TextInput, View, type TextInputInstance } from 'react-native';
import { KeyboardStickyView } from 'react-native-keyboard-controller';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Glass } from '@/components/ui/glass';
import { Icon } from '@/components/ui/icon';
import { IconButton } from '@/components/ui/icon-button';
import { createStyles, useColors } from '@/hooks/use-styles';

type Props = {
  query: string;
  onQueryChange: (query: string) => void;
  /** Enter opens the best result. */
  onSubmit: () => void;
  onAdd: () => void;
};

/** For the dock of the recipes. It stands above the keyboard, so the results change right behind it. */
export function SearchBar({ query, onQueryChange, onSubmit, onAdd }: Props) {
  const { t } = useTranslation('recipes');
  const styles = useStyles();
  const colors = useColors();
  const { bottom } = useSafeAreaInsets();
  const input = useRef<TextInputInstance>(null);
  const [isFocused, setIsFocused] = useState(false);
  const close = () => {
    onQueryChange('');
    input.current?.blur();
  };
  return (
    <KeyboardStickyView offset={{ opened: bottom }}>
      <View style={styles.bar}>
        <Glass style={styles.field}>
          <Icon of={Search} color="textMuted" />
          <TextInput
            ref={input}
            accessibilityLabel={t('search')}
            placeholder={t('search')}
            placeholderTextColor={colors.textMuted}
            selectionColor={colors.accent}
            value={query}
            onChangeText={onQueryChange}
            onSubmitEditing={onSubmit}
            onFocus={() => setIsFocused(true)}
            onBlur={() => setIsFocused(false)}
            autoCorrect={false}
            returnKeyType="go"
            enablesReturnKeyAutomatically
            style={styles.input}
          />
        </Glass>
        {isFocused || query ? (
          <IconButton icon={X} size={54} label={t('close_search')} onPress={close} />
        ) : (
          <IconButton icon={Plus} variant="primary" size={54} label={t('new')} onPress={onAdd} />
        )}
      </View>
    </KeyboardStickyView>
  );
}

const useStyles = createStyles((colors) => ({
  bar: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  field: {
    flex: 1,
    minHeight: 54,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 18,
    borderRadius: 27,
    borderCurve: 'continuous',
  },
  input: { flex: 1, paddingVertical: 12, fontFamily: 'Satoshi-Bold', fontSize: 17, color: colors.text },
}));
