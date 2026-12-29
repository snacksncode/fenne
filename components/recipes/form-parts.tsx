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
type Marked = { start: number; end: number };

type GrowingProps = Omit<TextInputProps, 'value'> & {
  ref?: Ref<TextInputInstance>;
  value: string;
  variant?: 'title' | 'date' | 'headline' | 'body' | 'subheadline';
  isMuted?: boolean;
  marked?: Marked[];
};

export function Growing({ value, variant = 'body', isMuted, style, marked, ...props }: GrowingProps) {
  const c = useColors();
  const font = inField(type[variant]);
  const line = { lineHeight: font.fontSize * FIELD_LINE };
  const [drawn, setDrawn] = useState<{ lines: Line[]; marked: Marked[] }>({ lines: [], marked: [] });
  const isDrawn = marked && textOf(drawn.lines).startsWith(value);
  return (
    <View style={style}>
      <View style={{ flexGrow: 1 }}>
        <NativeText
          accessible={false}
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
          maxFontSizeMultiplier={MOST[variant]}
          onTextLayout={marked && (({ nativeEvent }) => setDrawn({ lines: nativeEvent.lines, marked }))}
          style={[font, line, { opacity: 0 }]}
        >
          {`${value || props.placeholder || ''}\u200b`}
        </NativeText>
        {marked && <Marks lines={drawn.lines} marked={isDrawn ? marked : drawn.marked} font={font} most={MOST[variant]} />}
        <TextInput
          maxFontSizeMultiplier={MOST[variant]}
          multiline
          placeholderTextColor={c.onSurfaceMuted}
          rejectResponderTermination={false}
          {...caret(c.active)}
          {...props}
          value={marked ? undefined : value}
          style={[font, Platform.OS === 'android' && line, s.input, { color: isMuted ? c.onSurfaceMuted : c.onSurface }]}
        >
          {marked && pieces(value, 0, marked).map(({ text, mark }, index) => <NativeText key={index} style={mark && { color: c.onPill }}>{text}</NativeText>)}
        </TextInput>
      </View>
    </View>
  );
}

const textOf = (lines: Line[]) => lines.map(({ text }) => text).join('');

const pieces = (part: string, from: number, marked: Marked[]) => {
  const cuts = marked.flatMap(({ start, end }) => [start, end]).map((at) => Math.min(Math.max(at - from, 0), part.length));
  return [0, ...cuts].map((at, index) => ({ text: part.slice(at, cuts[index] ?? part.length), mark: index % 2 ? marked[(index - 1) / 2] : undefined }));
};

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

type ActionRowProps = { name: string; Icon: LucideIcon; isDestructive?: boolean; isMuted?: boolean; isBusy?: boolean; isOn?: boolean; onPress: () => void };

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
  input: { position: 'absolute', top: 0, bottom: -2, left: 0, right: 0, padding: 0, paddingTop: 0, textAlignVertical: 'top' },
  line: { position: 'absolute', left: 0, width: 1000, flexDirection: 'row' },
  pill: { marginHorizontal: -3, paddingHorizontal: 3, borderRadius: 7, borderCurve: 'continuous' },
  heading: { marginTop: TITLED_SPACE, marginHorizontal: MARGIN },
  row: { minHeight: 52, paddingHorizontal: MARGIN, paddingVertical: 4, flexDirection: 'row', alignItems: 'center', gap: 8 },
  icon: { width: 20, alignItems: 'center' },
});
