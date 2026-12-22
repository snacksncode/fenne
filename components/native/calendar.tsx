import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, View } from 'react-native';
import { Directions, GestureDetector, useCompetingGestures, useFlingGesture } from 'react-native-gesture-handler';
import { capitalize } from 'remeda';
import { CELL_RADIUS, INSET } from '@/components/native/section';
import { SystemIcon, type IconName } from '@/components/native/system-icon';
import { Text } from '@/components/native/text';
import { formatDay, formatMonth, getMonthDays, shiftMonth } from '@/date-tools';
import { createStyles } from '@/hooks/use-styles';
import { useToday } from '@/hooks/use-today';
import { haptics } from '@/lib/haptics';

type Props = {
  /** Any day of the visible month, 2026-12-22. */
  month: string;
  onMonthChange: (month: string) => void;
  selected?: string;
  /** The first day of a range that ends with `selected`. */
  from?: string;
  /** Days with a dot, each with what the dot says to a screen reader: "2 dania". */
  marks?: Record<string, string>;
  /** The first and the last day that can be chosen. */
  min?: string;
  max?: string;
  onSelect: (day: string) => void;
};

const MOST_CELLS = 6 * 7;

/** A month on a card. A finger or the arrows turn it, a day or a range can be chosen. */
export function Calendar({ month, onMonthChange, selected, from = selected, marks = {}, min, max, onSelect }: Props) {
  const { t, i18n } = useTranslation();
  const styles = useStyles();
  const today = useToday();
  // Every month is equally high, so that nothing moves under the finger.
  const days = [...getMonthDays(month), ...Array<null>(MOST_CELLS).fill(null)].slice(0, MOST_CELLS);
  const visible = month.slice(0, 7);
  const isFirst = !!min && visible <= min.slice(0, 7);
  const isLast = !!max && visible >= max.slice(0, 7);

  const turn = (by: number) => {
    if (by < 0 ? isFirst : isLast) return;
    haptics.select();
    onMonthChange(shiftMonth(month, by));
  };
  const swipe = useCompetingGestures(
    useFlingGesture({ direction: Directions.LEFT, runOnJS: true, onActivate: () => turn(1) }),
    useFlingGesture({ direction: Directions.RIGHT, runOnJS: true, onActivate: () => turn(-1) })
  );

  const arrow = (symbol: IconName, label: string, by: number, isOff: boolean) => (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: isOff }}
      disabled={isOff}
      onPress={() => turn(by)}
      style={({ pressed }) => [styles.arrow, (pressed || isOff) && styles.off]}
    >
      <SystemIcon of={symbol} size={19} color="tint" weight="semibold" />
    </Pressable>
  );
  return (
    <GestureDetector gesture={swipe}>
      <View style={styles.card}>
        <View style={styles.header}>
          <Text variant="headline" accessibilityLiveRegion="polite" maxFontSizeMultiplier={1.6} style={styles.month}>
            {capitalize(formatMonth(month, i18n.language))}
          </Text>
          {arrow('back', t('previous_month'), -1, isFirst)}
          {arrow('chevron', t('next_month'), 1, isLast)}
        </View>
        <View style={styles.days} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
          {t('weekdays')
            .split(' ')
            .map((weekday) => (
              <Text
                key={weekday}
                variant="footnote"
                color="labelMuted"
                maxFontSizeMultiplier={1.3}
                style={styles.weekday}
              >
                {weekday}
              </Text>
            ))}
        </View>
        <View style={styles.days}>
          {days.map((day, index) => {
            if (!day) return <View key={index} style={styles.cell} />;
            const isEnd = day === selected || (!!selected && day === from);
            const isInRange = !!selected && !!from && from < selected && day >= from && day <= selected;
            const isOff = (!!min && day < min) || (!!max && day > max);
            return (
              <Pressable
                key={day}
                accessibilityRole="button"
                accessibilityLabel={[formatDay(day, i18n.language), marks[day]].filter(Boolean).join(', ')}
                accessibilityState={{ selected: isEnd || isInRange, disabled: isOff }}
                disabled={isOff}
                onPress={() => {
                  haptics.select();
                  onSelect(day);
                }}
                style={styles.cell}
              >
                {isInRange && (
                  <View
                    style={[styles.range, day === from && styles.rangeStart, day === selected && styles.rangeEnd]}
                  />
                )}
                <View style={[styles.day, day === today && styles.today, isEnd && styles.end]}>
                  <Text
                    variant={isEnd || day === today ? 'headline' : 'body'}
                    color={isEnd ? 'cell' : isOff ? 'labelFaint' : 'label'}
                    maxFontSizeMultiplier={1.4}
                  >
                    {Number(day.slice(-2))}
                  </Text>
                  {marks[day] && <View style={[styles.dot, isEnd && styles.dotOnEnd]} />}
                </View>
              </Pressable>
            );
          })}
        </View>
      </View>
    </GestureDetector>
  );
}

const DAY = 42;
const useStyles = createStyles((colors) => ({
  card: {
    marginTop: 20,
    marginHorizontal: INSET,
    paddingVertical: 10,
    paddingHorizontal: 10,
    borderRadius: CELL_RADIUS,
    borderCurve: 'continuous',
    backgroundColor: colors.cell,
  },
  header: { flexDirection: 'row', alignItems: 'center', paddingLeft: 10 },
  month: { flex: 1 },
  arrow: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  off: { opacity: 0.3 },
  days: { flexDirection: 'row', flexWrap: 'wrap' },
  weekday: { width: `${100 / 7}%`, textAlign: 'center', paddingVertical: 6 },
  cell: { width: `${100 / 7}%`, minHeight: 46, alignItems: 'center', justifyContent: 'center' },
  range: { ...StyleSheet.absoluteFill, top: 2, bottom: 2, backgroundColor: colors.control },
  rangeStart: { left: '50%' },
  rangeEnd: { right: '50%' },
  day: { width: DAY, height: DAY, borderRadius: DAY / 2, alignItems: 'center', justifyContent: 'center' },
  today: { backgroundColor: colors.control },
  end: { backgroundColor: colors.label },
  dot: { position: 'absolute', bottom: 4, width: 4, height: 4, borderRadius: 2, backgroundColor: colors.labelMuted },
  dotOnEnd: { backgroundColor: colors.cell },
}));
