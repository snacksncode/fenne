import type { LucideIcon } from 'lucide-react-native';
import { type Ref, useState } from 'react';
import { ActivityIndicator, Platform, Pressable, StyleSheet, Text as NativeText, TextInput, type TextInputInstance, type TextInputProps, type TextStyle, View } from 'react-native';
import { MOST, Text } from '@/components/native/text';
import { type GroupKind, GroupTitle } from '@/components/ui/group-title';
import { Switch } from '@/components/ui/switch';
import { FIELD_LINE, inField, MARGIN, TITLED_SPACE, type } from '@/constants/design';
import { useColors } from '@/hooks/use-styles';
import { caret } from '@/lib/caret';

type Line = { text: string; y: number };
/** Where a time stands, which starts a timer while cooking. */
type Marked = { start: number; end: number };

type GrowingProps = Omit<TextInputProps, 'value'> & {
  ref?: Ref<TextInputInstance>;
  value: string;
  variant?: 'title' | 'date' | 'headline' | 'body' | 'subheadline';
  isMuted?: boolean;
  /** Drawn already while they are being written. Given only for a line of the steps, also when it has none. */
  marked?: Marked[];
};

/** Grows with its text and leaves the scrolling to the page. */
export function Growing({ value, variant = 'body', isMuted, style, marked, ...props }: GrowingProps) {
  const c = useColors();
  const font = inField(type[variant]);
  const line = { lineHeight: font.fontSize * FIELD_LINE };
  const [drawn, setDrawn] = useState<{ lines: Line[]; marked: Marked[] }>({ lines: [], marked: [] });
  // The lines come a moment after a letter, and until then the old ones go with their own marks.
  const isDrawn = marked && textOf(drawn.lines).startsWith(value);
  return (
    <View style={style}>
      <View style={{ flexGrow: 1 }}>
        {/* The field takes the height of the same text, so it is right at once and also when the text gets shorter. */}
        <NativeText
          accessible={false}
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
          maxFontSizeMultiplier={MOST[variant]}
          onTextLayout={marked && (({ nativeEvent }) => setDrawn({ lines: nativeEvent.lines, marked }))}
          style={[font, line, { opacity: 0 }]}
        >
          {/* An empty line at the end has no height without a character. */}
          {`${value || props.placeholder || ''}\u200b`}
        </NativeText>
        {marked && <Marks lines={drawn.lines} marked={isDrawn ? marked : drawn.marked} font={font} most={MOST[variant]} />}
        <TextInput
          maxFontSizeMultiplier={MOST[variant]}
          multiline
          placeholderTextColor={c.onSurfaceMuted}
          // Otherwise a finger that scrolls the page ends up writing in the field where it started.
          rejectResponderTermination={false}
          {...caret(c.active)}
          {...props}
          // A field that changed between the two while somebody writes would mix up the letters.
          value={marked ? undefined : value}
          // iOS draws such lines by itself. Android has no gap between them until it is told.
          style={[font, Platform.OS === 'android' && line, s.input, { color: isMuted ? c.onSurfaceMuted : c.onSurface }]}
        >
          {marked && pieces(value, 0, marked).map(({ text, mark }, index) => <NativeText key={index} style={mark && { color: c.onPill }}>{text}</NativeText>)}
        </TextInput>
      </View>
    </View>
  );
}

const textOf = (lines: Line[]) => lines.map(({ text }) => text).join('');

/** A part of a text, which starts at `from`, cut where its marks are. */
const pieces = (part: string, from: number, marked: Marked[]) => {
  const cuts = marked.flatMap(({ start, end }) => [start, end]).map((at) => Math.min(Math.max(at - from, 0), part.length));
  return [0, ...cuts].map((at, index) => ({ text: part.slice(at, cuts[index] ?? part.length), mark: index % 2 ? marked[(index - 1) / 2] : undefined }));
};

/** A field can only draw a square behind words, so the pills lie under it, moved to their places by the same words unseen. */
function Marks({ lines, marked, font, most }: { lines: Line[]; marked: Marked[]; font: TextStyle; most: number }) {
  const c = useColors();
  return lines.map((line, index) => {
    const parts = pieces(line.text, textOf(lines.slice(0, index)).length, marked);
    if (!parts.some(({ text, mark }) => mark && text)) return null;
    return (
      <View key={index} pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={[s.line, { top: line.y }]}>
        {parts.map(({ text, mark }, at) =>
          !text ? null : (
            <View key={at} style={mark && [s.pill, { backgroundColor: c.pill }]}>
              {/* Spaces at the end of a text have no width. */}
              <NativeText maxFontSizeMultiplier={most} numberOfLines={1} style={[font, { opacity: 0 }]}>{(mark ? text.trimEnd() : text).replaceAll(' ', '\u00a0')}</NativeText>
            </View>
          )
        )}
      </View>
    );
  });
}

export function Heading({ kind, isOverLines, children }: { kind: GroupKind; isOverLines?: boolean; children: string }) {
  return <GroupTitle kind={kind} isOverLines={isOverLines} style={s.heading}>{children}</GroupTitle>;
}

type ActionRowProps = { name: string; Icon: LucideIcon; isDestructive?: boolean; isMuted?: boolean; isBusy?: boolean; /** Given to a row that is a switch. */ isOn?: boolean; onPress: () => void };

/** Something to do with the whole recipe or its text. */
export function ActionRow({ name, Icon, isDestructive, isMuted, isBusy, isOn, onPress }: ActionRowProps) {
  const c = useColors();
  const color = isDestructive ? c.danger : isMuted ? c.onSurfaceMuted : c.onSurface;
  return (
    <Pressable accessibilityRole={isOn === undefined ? 'button' : 'switch'} accessibilityState={{ busy: isBusy, checked: isOn }} disabled={isBusy} onPress={onPress} style={({ pressed }) => [s.row, pressed && { backgroundColor: c.pressed }]}>
      <View style={s.icon}>{isBusy ? <ActivityIndicator size="small" color={color} /> : <Icon size={20} color={color} strokeWidth={2.2} />}</View>
      <Text variant="headline" style={{ flex: 1, color }}>{name}</Text>
      {isOn !== undefined && <Switch isOn={isOn} onChange={onPress} />}
    </Pressable>
  );
}

const s = StyleSheet.create({
  // Two points more than the text, or it would scroll by itself and stop the page under a finger.
  input: { position: 'absolute', top: 0, bottom: -2, left: 0, right: 0, padding: 0, paddingTop: 0, textAlignVertical: 'top' },
  // Wider than the lines, so that no word is cut at the end.
  line: { position: 'absolute', left: 0, width: 1000, flexDirection: 'row' },
  // It goes a bit around the words and takes no more place than they do.
  pill: { marginHorizontal: -3, paddingHorizontal: 3, borderRadius: 7, borderCurve: 'continuous' },
  heading: { marginTop: TITLED_SPACE, marginHorizontal: MARGIN },
  row: { minHeight: 52, paddingHorizontal: MARGIN, paddingVertical: 4, flexDirection: 'row', alignItems: 'center', gap: 8 },
  icon: { width: 20, alignItems: 'center' },
});
