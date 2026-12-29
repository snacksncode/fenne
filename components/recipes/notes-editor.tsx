import { Bold, Heading2, Italic, KeyboardOff, List, ListOrdered } from 'lucide-react-native';
import type { RefObject } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet } from 'react-native';
import { EnrichedTextInput, type EnrichedTextInputInstance, type OnChangeStateEvent } from 'react-native-enriched-html';
import { Tool, Toolbar, ToolSpace } from '@/components/recipes/toolbar';
import { useNotesStyle } from '@/components/recipes/use-notes-style';
import { MARGIN } from '@/constants/design';
import { useColors } from '@/hooks/use-styles';
import { caret } from '@/lib/caret';

export type NotesFormat = OnChangeStateEvent;

type EditorProps = {
  ref: RefObject<EnrichedTextInputInstance | null>;
  /** Only what it starts with. It keeps the text by itself. */
  initialHtml: string;
  onChange: (html: string) => void;
  /** The toolbar is only for writing. */
  onWriting: (isWriting: boolean) => void;
  onFormat: (format: NotesFormat) => void;
};

/** For writing how to make it. */
export function NotesEditor({ ref, initialHtml, onChange, onWriting, onFormat }: EditorProps) {
  const { t } = useTranslation('recipes');
  const colors = useColors();
  const { text, html } = useNotesStyle();
  return (
    <EnrichedTextInput
      ref={ref}
      accessibilityLabel={t('preparation')}
      defaultValue={initialHtml}
      scrollEnabled={false}
      cursorColor={colors.active}
      selectionColor={caret(colors.active).selectionColor}
      onChangeHtml={({ nativeEvent }) => onChange(nativeEvent.value)}
      onChangeState={({ nativeEvent }) => onFormat(nativeEvent)}
      onFocus={() => onWriting(true)}
      onBlur={() => onWriting(false)}
      htmlStyle={html}
      style={{ ...text, ...styles.input }}
    />
  );
}

const TOOLS = [
  { name: 'ordered', state: 'orderedList', Icon: ListOrdered, toggle: 'toggleOrderedList' },
  { name: 'unordered', state: 'unorderedList', Icon: List, toggle: 'toggleUnorderedList' },
  { name: 'heading', state: 'h2', Icon: Heading2, toggle: 'toggleH2' },
  { name: 'bold', state: 'bold', Icon: Bold, toggle: 'toggleBold' },
  { name: 'italic', state: 'italic', Icon: Italic, toggle: 'toggleItalic' },
] as const;

type ToolbarProps = { editor: RefObject<EnrichedTextInputInstance | null>; format: NotesFormat | null };

export function NotesToolbar({ editor, format }: ToolbarProps) {
  const { t } = useTranslation('recipes');
  return (
    <Toolbar>
      {TOOLS.map(({ name, state, Icon, toggle }) => (
        <Tool
          key={name}
          name={t(`format.${name}`)}
          Icon={Icon}
          isOn={format?.[state].isActive}
          isOff={format?.[state].isBlocking}
          onPress={() => editor.current?.[toggle]()}
        />
      ))}
      <ToolSpace />
      <Tool name={t('close_keyboard')} Icon={KeyboardOff} onPress={() => editor.current?.blur()} />
    </Toolbar>
  );
}

const styles = StyleSheet.create({
  input: { minHeight: 140, marginHorizontal: MARGIN, paddingVertical: 4 },
});
