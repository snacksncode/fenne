import { AlarmClockCheck, Lightbulb, Pause, Timer as TimerIcon } from 'lucide-react-native';
import type { ReactNode, Ref } from 'react';
import { useTranslation } from 'react-i18next';
import { Platform, StyleSheet, useWindowDimensions, View, type ViewInstance } from 'react-native';
import { nameOf } from '@/components/cook/timer-name';
import { GlassTouch } from '@/components/native/glass-touch';
import { Text } from '@/components/native/text';
import { Swap } from '@/components/ui/swap';
import { useColors } from '@/hooks/use-styles';
import type { Paragraph, Timer } from '@/lib/recipe-text';
import { tied } from '@/utils/tied';

/** To be read from where the pot stands. */
const SIZE = 20;
const LINE = 31;
/** Of a time on its button, a bit less than the line. */
const PILL = 30;
const LARGEST = 1.7;

type Clock = 'ready' | 'running' | 'paused';
const clocks = { ready: TimerIcon, running: AlarmClockCheck, paused: Pause };

type Props = {
  ref?: Ref<ViewInstance>;
  paragraph: Paragraph;
  /** What the timer of a time in the text does now. */
  clockOf: (start: number) => Clock;
  onTimer: (timer: Timer & { name: string }) => void;
};

/** A paragraph to cook from. Only a time is on a color, because it is a button that starts its own timer. Nothing is added to what somebody wrote. The space around it is up to the page. */
export function CookParagraph({ ref, paragraph: { kind, text, timers }, clockOf, onTimer }: Props) {
  const { t } = useTranslation('recipes');
  const c = useColors();
  const scale = Math.max(1, Math.min(useWindowDimensions().fontScale, LARGEST));
  if (kind === 'heading') return <View ref={ref} collapsable={false}><Text accessibilityRole="header" variant="dish">{text}</Text></View>;

  const press = (time: Timer) => onTimer({ ...time, name: nameOf(time, text) });
  const isTip = kind === 'tip';
  const marks = timers.map((time) => ({
    start: time.start,
    end: time.start + time.text.length,
    draw: (words: string) => {
      const clock = clockOf(time.start);
      const Icon = clocks[clock];
      return (
        <View key={time.start} style={[s.place, { height: PILL * scale }]}>
          <GlassTouch
            accessible={false}
            hitSlop={8}
            onPress={() => press(time)}
            tint={c.pill}
            edge={c.pillOutline}
            containerStyle={s.lower}
            style={[s.time, { height: PILL * scale }]}
          >
            <Swap id={clock}><Icon size={17 * scale} color={c.onPill} strokeWidth={2.4} /></Swap>
            <Text maxFontSizeMultiplier={LARGEST} style={[s.strong, { color: c.onPill }]}>{words}</Text>
          </GlassTouch>
        </View>
      );
    },
  }));

  const words = tied(text);
  /** What touches a button, e.g. a full stop, stays with it at the end of a line. */
  const between = (from: number, to: number) => {
    const part = words.slice(from, to);
    return `${from > 0 && /^\S/.test(part) ? JOINER : ''}${part}${to < words.length && /\S$/.test(part) ? JOINER : ''}`;
  };
  return (
    <View ref={ref} collapsable={false}>
      {/* A screen reader does not see a button inside a text, so it gets the whole paragraph with its times as actions. */}
      <View
        accessible
        accessibilityLabel={text}
        accessibilityActions={timers.map((time) => ({ name: `${time.start}`, label: t('timer', { time: time.text }) }))}
        onAccessibilityAction={({ nativeEvent }) => {
          const time = timers.find(({ start }) => `${start}` === nativeEvent.actionName);
          if (time) press(time);
        }}
        pointerEvents="none"
        style={StyleSheet.absoluteFill}
      />
      <Text accessible={false} maxFontSizeMultiplier={LARGEST} style={[s.text, isTip && s.small, isTip && !timers.length && { lineHeight: SMALL_LINE }]}>
        {marks.flatMap(({ start, end, draw }, index) => [between(marks[index - 1]?.end ?? 0, start), draw(words.slice(start, end))])}
        {between(marks.at(-1)?.end ?? 0, words.length)}
      </Text>
    </View>
  );
}

/** What to look out for at this moment, together on one card under the paragraph. */
export function CookTips({ children }: { children: ReactNode }) {
  const c = useColors();
  const scale = Math.max(1, Math.min(useWindowDimensions().fontScale, LARGEST));
  return (
    <View style={[s.tips, { backgroundColor: c.card, borderColor: c.cardOutline }]}>
      <View style={{ height: SMALL_LINE * scale, justifyContent: 'center' }}><Lightbulb size={20} color={c.onSurfaceMuted} strokeWidth={2.2} /></View>
      <View style={s.tipLines}>{children}</View>
    </View>
  );
}

/** No line ends here. */
const JOINER = '\u2060';

const SMALL_LINE = 26;
const s = StyleSheet.create({
  text: { fontSize: SIZE, lineHeight: LINE },
  small: { fontSize: 18 },
  strong: { fontFamily: 'Satoshi-Bold', fontSize: SIZE - 1, lineHeight: PILL },
  // The words on it stand on the line of the text. Android puts the bottom of this place on it, and only what is inside can be moved.
  place: { justifyContent: 'center', top: 1.5 },
  lower: { top: Platform.OS === 'ios' ? 0 : 7 },
  time: { borderRadius: PILL / 2, paddingLeft: 9, paddingRight: 12, flexDirection: 'row', alignItems: 'center', gap: 4 },
  tips: { flexDirection: 'row', gap: 12, paddingVertical: 14, paddingHorizontal: 16, borderWidth: 1, borderRadius: 18, borderCurve: 'continuous' },
  tipLines: { flex: 1, gap: 6 },
});
