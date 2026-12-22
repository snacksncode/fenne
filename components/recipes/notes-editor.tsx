import {
  Bold,
  Heading1,
  Heading2,
  Heading3,
  Italic,
  KeyboardOff,
  List,
  ListOrdered,
  Underline,
  type LucideIcon,
} from 'lucide-react-native';
import { type RefObject } from 'react';
import { useTranslation } from 'react-i18next';
import { ScrollView, View } from 'react-native';
import {
  EnrichedTextInput,
  type EnrichedTextInputInstance,
  type OnChangeStateEvent,
} from 'react-native-enriched-html';
import { KeyboardStickyView } from 'react-native-keyboard-controller';
import { useNotesStyle } from '@/components/recipes/use-notes-style';
import { Glass } from '@/components/ui/glass';
import { IconButton } from '@/components/ui/icon-button';
import { radius } from '@/constants/layout';
import { createStyles, useColors } from '@/hooks/use-styles';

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
      cursorColor={colors.accent}
      selectionColor={colors.accent}
      onChangeHtml={({ nativeEvent }) => onChange(nativeEvent.value)}
      onChangeState={({ nativeEvent }) => onFormat(nativeEvent)}
      onFocus={() => onWriting(true)}
      onBlur={() => onWriting(false)}
      htmlStyle={html}
      style={{ ...text, ...styles.input }}
    />
  );
}

type ToolbarProps = { editor: RefObject<EnrichedTextInputInstance | null>; format: NotesFormat; bottom: number };

/** Stands on the keyboard while the notes are being written. */
export function NotesToolbar({ editor, format, bottom }: ToolbarProps) {
  const { t } = useTranslation('recipes');
  const styles = useStyles();
  const button = (
    icon: LucideIcon,
    label: string,
    { isActive, isBlocking }: NotesFormat['bold'],
    toggle: (input: EnrichedTextInputInstance) => void
  ) => (
    <IconButton
      key={label}
      icon={icon}
      size={44}
      variant={isActive ? 'quiet' : 'plain'}
      label={label}
      isDisabled={isBlocking}
      onPress={() => editor.current && toggle(editor.current)}
    />
  );
  return (
    <KeyboardStickyView offset={{ opened: bottom }}>
      <Glass style={styles.toolbar}>
        <ScrollView horizontal keyboardShouldPersistTaps="always" showsHorizontalScrollIndicator={false}>
          {button(ListOrdered, t('format.ordered'), format.orderedList, (input) => input.toggleOrderedList())}
          {button(List, t('format.unordered'), format.unorderedList, (input) => input.toggleUnorderedList())}
          {button(Bold, t('format.bold'), format.bold, (input) => input.toggleBold())}
          {button(Italic, t('format.italic'), format.italic, (input) => input.toggleItalic())}
          {button(Underline, t('format.underline'), format.underline, (input) => input.toggleUnderline())}
          {button(Heading1, t('format.h1'), format.h1, (input) => input.toggleH1())}
          {button(Heading2, t('format.h2'), format.h2, (input) => input.toggleH2())}
          {button(Heading3, t('format.h3'), format.h3, (input) => input.toggleH3())}
        </ScrollView>
        <View style={styles.line} />
        <IconButton
          icon={KeyboardOff}
          size={44}
          variant="plain"
          label={t('close_keyboard')}
          onPress={() => editor.current?.blur()}
        />
      </Glass>
    </KeyboardStickyView>
  );
}

const useStyles = createStyles((colors) => ({
  input: {
    minHeight: 140,
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderRadius: radius.card,
    backgroundColor: colors.fill,
  },
  toolbar: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 5,
    borderRadius: 27,
    borderCurve: 'continuous',
    overflow: 'hidden',
  },
  line: { width: 1, height: 24, backgroundColor: colors.line },
}));
