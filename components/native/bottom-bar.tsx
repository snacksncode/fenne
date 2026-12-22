import { useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View, type TextInputInstance } from 'react-native';
import { RoundButton } from '@/components/native/round-button';
import { SearchField } from '@/components/native/search-field';
import { BAR_GAP, BAR_HEIGHT } from '@/constants/design';

export type BarProps = {
  search?: {
    placeholder: string;
    /** After every letter, and an empty one after the end of the search. */
    onChange: (query: string) => void;
    /** Writing here adds: the plus and the key on the keyboard take what was typed and leave the keyboard open. */
    onSubmit?: (text: string) => void;
  };
  /** The round plus, in the same place on every tab. */
  add?: { label: string; onPress: () => void };
};

/** Glass above the tabs. The keyboard carries it, and while searching the plus gives way to the end of the search. */
export function BottomBar({ search, add }: BarProps) {
  const { t } = useTranslation('common');
  const field = useRef<TextInputInstance>(null);
  const [text, setText] = useState('');
  const [isFocused, setIsFocused] = useState(false);

  const change = (next: string) => {
    setText(next);
    search?.onChange(next);
  };
  const submit = search?.onSubmit;
  const take = () => {
    if (!text.trim()) return;
    submit?.(text.trim());
    change('');
  };
  const isSearching = !!search && !submit && (isFocused || !!text);
  return (
    <View pointerEvents="box-none" style={styles.bar}>
      {search && (
        <SearchField
          ref={field}
          symbol={submit ? 'list' : 'search'}
          placeholder={search.placeholder}
          value={text}
          onChange={change}
          onSubmit={submit && take}
          onFocus={() => setIsFocused(true)}
          onBlur={() => setIsFocused(false)}
          style={styles.field}
        />
      )}
      {isSearching ? (
        <RoundButton
          symbol="close"
          label={t('close')}
          size={BAR_HEIGHT}
          onPress={() => {
            field.current?.blur();
            change('');
          }}
        />
      ) : (
        add && (
          <RoundButton
            symbol="add"
            isMain
            label={add.label}
            size={BAR_HEIGHT}
            onPress={submit && text.trim() ? take : add.onPress}
          />
        )
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: { flexDirection: 'row', justifyContent: 'flex-end', gap: BAR_GAP },
  field: { flex: 1 },
});
