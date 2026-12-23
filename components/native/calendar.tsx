import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, View } from 'react-native';
import { Directions, GestureDetector, useCompetingGestures, useFlingGesture } from 'react-native-gesture-handler';
import { capitalize } from 'remeda';
import { INSET } from '@/components/native/section';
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
  /** Days with dots, one for each meal up to three. The words start with the number, for a screen reader: "2 dania". */
  marks?: Record<string, string>;
  /** The first and the last day that can be chosen. */
  min?: string;
  max?: string;
  onSelect: (day: string) => void;
};

/** A month. A finger or the arrows turn it, a day or a range can be chosen. */
export function Calendar({ month, onMonthChange, selected, from = selected, marks = {}, min, max, onSelect }: Props) {
  const { t, i18n } = useTranslation();
  const styles = useStyles();
  const today = useToday();
  // Always six weeks, so that nothing moves under the finger. The days around the month fill them.
  const visible = month.slice(0, 7);
  const days = getMonthDays(month);
  const hasMarks = Object.keys(marks).length > 0;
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
      <SystemIcon of={symbol} size={22} />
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
            const isInRange = !!selected && !!from && from < selected && day >= from && day <= selected;
            // The two ends of a range look the same. Otherwise a full mark is always today, as in the Menu.
            const isRange = !!from && from !== selected;
            const isChosen = day === selected || (!!selected && day === from);
            const isFull = day === today || (isRange && isChosen);
            const isOutside = !day.startsWith(visible);
            const isOff = (!!min && day < min) || (!!max && day > max);
            return (
              <Pressable
                key={day}
                accessibilityRole="button"
                accessibilityLabel={[formatDay(day, i18n.language), marks[day]].filter(Boolean).join(', ')}
                accessibilityState={{ selected: isChosen || isInRange, disabled: isOff }}
                disabled={isOff}
                onPress={() => {
                  haptics.select();
                  onSelect(day);
                }}
                style={styles.cell}
              >
                {isInRange && (
                  <View
                    style={[
                      styles.range,
                      (day === from || index % 7 === 0) && styles.rangeStart,
                      (day === selected || index % 7 === 6) && styles.rangeEnd,
                    ]}
                  />
                )}
                <View
                  style={[styles.day, isChosen && styles.chosen, isFull && styles.full, hasMarks && styles.dayWithDot]}
                >
                  <Text
                    variant={isChosen || isFull ? 'headline' : 'body'}
                    color={isFull ? 'onText' : isOff ? 'labelFaint' : isOutside && !min ? 'labelMuted' : 'label'}
                    maxFontSizeMultiplier={1.4}
                    style={isOff && styles.gone}
                  >
                    {Number(day.slice(-2))}
                  </Text>
                  {!!marks[day] && (
                    <View style={styles.dots}>
                      {Array.from({ length: Math.min(Number.parseInt(marks[day], 10) || 1, MOST_DOTS) }, (_, dot) => (
                        <View key={dot} style={[styles.dot, isFull && styles.dotOnFull]} />
                      ))}
                    </View>
                  )}
                </View>
              </Pressable>
            );
          })}
        </View>
      </View>
    </GestureDetector>
  );
}

const MOST_DOTS = 3;
const DAY = 42;
const CORNER = 12;
const useStyles = createStyles((colors) => ({
  card: {
    marginTop: 8,
    marginHorizontal: INSET - 8,
  },
  header: { flexDirection: 'row', alignItems: 'center', paddingLeft: 8 },
  month: { flex: 1 },
  arrow: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  off: { opacity: 0.3 },
  days: { flexDirection: 'row', flexWrap: 'wrap' },
  weekday: { width: `${100 / 7}%`, textAlign: 'center', paddingVertical: 6 },
  cell: { width: `${100 / 7}%`, minHeight: 46, alignItems: 'center', justifyContent: 'center' },
  range: { ...StyleSheet.absoluteFill, top: 2, bottom: 2, backgroundColor: colors.control },
  // Never further than the day itself, whose corners it has at both ends of every week.
  rangeStart: { left: '50%', marginLeft: -DAY / 2, borderTopLeftRadius: CORNER, borderBottomLeftRadius: CORNER },
  rangeEnd: { right: '50%', marginRight: -DAY / 2, borderTopRightRadius: CORNER, borderBottomRightRadius: CORNER },
  day: { width: DAY, height: DAY, borderRadius: CORNER, alignItems: 'center', justifyContent: 'center' },
  chosen: { borderWidth: 2, borderColor: colors.text, backgroundColor: colors.control },
  full: { borderWidth: 0, backgroundColor: colors.text },
  gone: { opacity: 0.6 },
  // The dots are not in the flow, and all the numbers are a little higher, so that they stay in one line.
  dayWithDot: { paddingBottom: 5 },
  dots: { position: 'absolute', bottom: 6, flexDirection: 'row', gap: 3 },
  dot: { width: 4, height: 4, borderRadius: 2, backgroundColor: colors.labelMuted },
  dotOnFull: { backgroundColor: colors.onText },
}));
