import { useRef, useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View, type TextInputInstance } from 'react-native';
import { RoundButton } from '@/components/native/round-button';
import { SearchField } from '@/components/native/search-field';
import { BAR_GAP, BAR_HEIGHT } from '@/constants/design';

export type BarProps = {
  search?: {
    placeholder: string;
    /** Only when something else than typing can also change it. */
    query?: string;
    /** After every letter, and an empty one after the end of the search. */
    onChange: (query: string) => void;
    /** Writing here adds: the plus and the key on the keyboard take what was typed and leave the keyboard open. */
    onSubmit?: (text: string) => void;
    /** When the field is opened and when it is closed again. */
    onOpenChange?: (isOpen: boolean) => void;
    /**
     * What was found, over the content while the field is open. The content stays under it as it was, and so does its
     * place after the end of the search.
     */
    results?: ReactNode;
  };
  /** The round plus, in the same place on every tab. Without `onPress` it opens the field. */
  add?: { label: string; onPress?: () => void };
};

type Props = BarProps & { isOpen: boolean; onOpenChange: (isOpen: boolean) => void };

/** Glass above the tabs. The keyboard carries it, and while searching the plus gives way to the end of the search. */
export function BottomBar({ search, add, isOpen, onOpenChange }: Props) {
  const { t } = useTranslation('common');
  const field = useRef<TextInputInstance>(null);
  const [typed, setTyped] = useState('');
  const text = search?.query ?? typed;

  const change = (next: string) => {
    setTyped(next);
    search?.onChange(next);
  };
  const submit = search?.onSubmit;
  const take = () => {
    if (!text.trim()) return;
    submit?.(text.trim());
    change('');
  };
  return (
    <View pointerEvents="box-none" style={styles.bar}>
      {search && (
        <SearchField
          ref={field}
          symbol={submit ? undefined : 'search'}
          placeholder={search.placeholder}
          value={text}
          onChange={change}
          onSubmit={submit && take}
          onFocus={() => onOpenChange(true)}
          // What can be added stays until it is closed, also when scrolling hides the keyboard.
          onBlur={() => !submit && !text && onOpenChange(false)}
          style={styles.field}
        />
      )}
      {isOpen && !(submit && text.trim()) ? (
        <RoundButton
          symbol="close"
          label={t('close')}
          size={BAR_HEIGHT}
          onPress={() => {
            field.current?.blur();
            change('');
            onOpenChange(false);
          }}
        />
      ) : (
        add && (
          <RoundButton
            symbol="add"
            isMain
            label={add.label}
            size={BAR_HEIGHT}
            onPress={submit && text.trim() ? take : (add.onPress ?? (() => field.current?.focus()))}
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
