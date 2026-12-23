import { useTranslation } from 'react-i18next';
import { Pressable, View, type LayoutChangeEvent } from 'react-native';
import Animated from 'react-native-reanimated';
import { Text } from '@/components/native/text';
import { axis, MARGIN, type } from '@/constants/design';
import { createStyles } from '@/hooks/use-styles';
import { haptics } from '@/lib/haptics';
import type { RecipeStep, Timer } from '@/lib/recipe-steps';

type Props = {
  step: RecipeStep;
  /** Nothing when it is the only one. */
  number: number | null;
  /** Some step has a number of two digits, and all the texts start in one line. */
  isWide: boolean;
  /** The heading above it, when it is the first one of a part. */
  title: string | null;
  isCurrent: boolean;
  onSelect: () => void;
  /** One of the times in the text was touched. */
  onTimer: (timer: Timer) => void;
  onLayout: (event: LayoutChangeEvent) => void;
};

/** The current step stands out from its neighbours only by its color, so that nothing moves when it changes. */
export function Step({ step, number, isWide, title, isCurrent, onSelect, onTimer, onLayout }: Props) {
  const { t } = useTranslation('recipes');
  const styles = useStyles();
  const color = isCurrent ? styles.current : styles.other;
  return (
    <View onLayout={onLayout}>
      {title && (
        <Text
          variant="section"
          color="labelMuted"
          accessibilityRole="header"
          style={[styles.title, !!number && styles.next]}
        >
          {title}
        </Text>
      )}
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ selected: isCurrent }}
        accessibilityActions={step.timers.map(({ text }) => ({ name: text, label: t('timer_start', { time: text }) }))}
        onAccessibilityAction={({ nativeEvent }) => {
          const timer = step.timers.find(({ text }) => text === nativeEvent.actionName);
          if (timer) onTimer(timer);
        }}
        // Not `disabled` when it is the current one, or a screen reader would call it unavailable.
        onPress={() => {
          if (isCurrent) return;
          haptics.select();
          onSelect();
        }}
        style={styles.step}
      >
        {number !== null && (
          <Animated.Text
            dynamicTypeRamp="title2"
            maxFontSizeMultiplier={LARGEST}
            style={[styles.text, styles.number, isWide && styles.wide, color]}
          >
            {number}
          </Animated.Text>
        )}
        <Animated.Text
          dynamicTypeRamp="title2"
          maxFontSizeMultiplier={LARGEST}
          style={[styles.text, styles.words, color]}
        >
          {split(step).map((part, index) => {
            // Otherwise the line under a time touches the comma after it.
            if (typeof part === 'string') return index ? part.replace(/^(?=[.,;:!?)])/, '\u2060\u200a\u2060') : part;
            // "8–10 minut" stays in one line.
            const time = part.text.replaceAll(' ', '\u00a0').replace(/[-–—]/, '\u2060$&\u2060');
            if (!isCurrent) return time;
            return (
              <Text
                key={index}
                maxFontSizeMultiplier={LARGEST}
                onPress={() => {
                  haptics.tap();
                  onTimer(part);
                }}
                style={[styles.text, styles.time]}
              >
                {time}
              </Text>
            );
          })}
        </Animated.Text>
      </Pressable>
    </View>
  );
}

/** The text of a step with its times cut out. */
function split({ text, timers }: RecipeStep): (string | Timer)[] {
  let end = 0;
  const parts = timers.flatMap((timer) => {
    const before = text.slice(end, timer.start);
    end = timer.start + timer.text.length;
    return [before, timer];
  });
  return [...parts, text.slice(end)];
}

/** The text is large already, and a whole step should fit above the buttons. */
const LARGEST = 1.75;

const useStyles = createStyles((colors) => ({
  title: { paddingTop: 12, paddingBottom: 4, paddingHorizontal: MARGIN },
  next: { paddingLeft: axis.list },
  step: { flexDirection: 'row', paddingVertical: 14, paddingHorizontal: MARGIN },
  text: {
    fontFamily: type.title2.fontFamily,
    fontSize: 24,
    lineHeight: 32,
    transitionProperty: 'color',
    transitionDuration: 150,
  },
  number: { minWidth: axis.list - MARGIN, paddingRight: 16 },
  wide: { minWidth: 48 },
  words: { flex: 1 },
  current: { color: colors.label },
  other: { color: colors.labelNear },
  time: { color: colors.tint, textDecorationLine: 'underline' },
}));
