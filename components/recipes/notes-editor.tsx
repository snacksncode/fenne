import type { RefObject } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, View } from 'react-native';
import { EnrichedTextInput, type EnrichedTextInputInstance, type OnChangeStateEvent } from 'react-native-enriched-html';
import { KeyboardStickyView } from 'react-native-keyboard-controller';
import { CELL_RADIUS, INSET } from '@/components/native/section';
import { SystemIcon } from '@/components/native/system-icon';
import { useNotesStyle } from '@/components/recipes/use-notes-style';
import { Glass } from '@/components/ui/glass';
import { createStyles, useColors } from '@/hooks/use-styles';
import { haptics } from '@/lib/haptics';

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

/** A card for writing how to make it. */
export function NotesEditor({ ref, initialHtml, onChange, onWriting, onFormat }: EditorProps) {
  const { t } = useTranslation('recipes');
  const styles = useStyles();
  const colors = useColors();
  const { text, html } = useNotesStyle();
  return (
    <EnrichedTextInput
      ref={ref}
      accessibilityLabel={t('preparation')}
      defaultValue={initialHtml}
      scrollEnabled={false}
      cursorColor={colors.primary}
      selectionColor={colors.primary}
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
  { name: 'ordered', state: 'orderedList', ios: 'list.number', android: 'format_list_numbered', toggle: 'toggleOrderedList' },
  { name: 'unordered', state: 'unorderedList', ios: 'list.bullet', android: 'format_list_bulleted', toggle: 'toggleUnorderedList' },
  { name: 'heading', state: 'h2', ios: 'textformat.size', android: 'format_size', toggle: 'toggleH2' },
  { name: 'bold', state: 'bold', ios: 'bold', android: 'format_bold', toggle: 'toggleBold' },
  { name: 'italic', state: 'italic', ios: 'italic', android: 'format_italic', toggle: 'toggleItalic' },
] as const;

type ToolbarProps = { editor: RefObject<EnrichedTextInputInstance | null>; format: NotesFormat | null };

/** Stands on the keyboard while the notes are being written, like in Notes. */
export function NotesToolbar({ editor, format }: ToolbarProps) {
  const { t } = useTranslation('recipes');
  const styles = useStyles();
  return (
    <KeyboardStickyView style={styles.sticky}>
      <Glass style={styles.toolbar}>
        {TOOLS.map(({ name, state, ios, android, toggle }) => (
          <Pressable
            key={name}
            accessibilityRole="button"
            accessibilityLabel={t(`format.${name}`)}
            accessibilityState={{ selected: format?.[state].isActive, disabled: format?.[state].isBlocking }}
            disabled={format?.[state].isBlocking}
            onPress={() => {
              haptics.select();
              editor.current?.[toggle]();
            }}
            style={[styles.tool, format?.[state].isActive && styles.active, format?.[state].isBlocking && styles.off]}
          >
            <SystemIcon of={{ ios, android }} size={19} weight="medium" />
          </Pressable>
        ))}
        <View style={styles.space} />
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('close_keyboard')}
          onPress={() => editor.current?.blur()}
          style={styles.tool}
        >
          <SystemIcon of={{ ios: 'keyboard.chevron.compact.down', android: 'keyboard_hide' }} size={19} weight="medium" />
        </Pressable>
      </Glass>
    </KeyboardStickyView>
  );
}

const useStyles = createStyles((colors) => ({
  input: {
    minHeight: 140,
    marginHorizontal: INSET,
    paddingHorizontal: INSET,
    paddingVertical: 16,
    borderRadius: CELL_RADIUS,
    backgroundColor: colors.cell,
  },
  sticky: { position: 'absolute', left: 0, right: 0, bottom: 0, padding: 8 },
  toolbar: { flexDirection: 'row', alignItems: 'center', gap: 2, padding: 4, borderRadius: 26, borderCurve: 'continuous' },
  tool: { width: 48, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  active: { backgroundColor: colors.control },
  off: { opacity: 0.3 },
  space: { flex: 1 },
}));
