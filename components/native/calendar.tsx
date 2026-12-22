import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, View } from 'react-native';
import { capitalize } from 'remeda';
import { CELL_RADIUS, INSET } from '@/components/native/section';
import { SystemIcon, type IconName } from '@/components/native/system-icon';
import { Text } from '@/components/native/text';
import { daysUntil, formatDay, formatMonth, getMonthDays, shiftMonth } from '@/date-tools';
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
  /** Days with a dot, e.g. those that have meals. */
  marked?: string[];
  /** The first and the last day that can be chosen. */
  min?: string;
  max?: string;
  onSelect: (day: string) => void;
};

/** A month on a card, as in the system's choice of a date. */
export function Calendar({ month, onMonthChange, selected, from = selected, marked = [], min, max, onSelect }: Props) {
  const { t, i18n } = useTranslation();
  const styles = useStyles();
  const today = useToday();
  const days = getMonthDays(month);
  const visible = month.slice(0, 7);

  const arrow = (symbol: IconName, label: string, by: number, isOff: boolean) => (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: isOff }}
      disabled={isOff}
      onPress={() => {
        haptics.select();
        onMonthChange(shiftMonth(month, by));
      }}
      style={({ pressed }) => [styles.arrow, (pressed || isOff) && styles.off]}
    >
      <SystemIcon of={symbol} size={19} color="tint" weight="semibold" />
    </Pressable>
  );
  return (
    <View style={styles.card}>
      <View style={styles.header}>
        <Text variant="headline" accessibilityLiveRegion="polite" maxFontSizeMultiplier={1.6} style={styles.month}>
          {capitalize(formatMonth(month, i18n.language))}
        </Text>
        {arrow('back', t('previous_month'), -1, !!min && visible <= min.slice(0, 7))}
        {arrow('chevron', t('next_month'), 1, !!max && visible >= max.slice(0, 7))}
      </View>
      <View style={styles.days} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
        {t('weekdays').split(' ').map((weekday) => (
          <Text key={weekday} variant="footnote" color="labelMuted" maxFontSizeMultiplier={1.3} style={styles.weekday}>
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
              accessibilityLabel={formatDay(day, i18n.language)}
              accessibilityState={{ selected: isEnd || isInRange, disabled: isOff }}
              disabled={isOff}
              onPress={() => {
                haptics.select();
                onSelect(day);
              }}
              style={styles.cell}
            >
              {isInRange && (
                <View style={[styles.range, day === from && styles.rangeStart, day === selected && styles.rangeEnd]} />
              )}
              <View style={[styles.day, isEnd && styles.end]}>
                <Text
                  variant={isEnd || daysUntil(day, today) === 0 ? 'headline' : 'body'}
                  color={isEnd ? 'cell' : isOff ? 'labelFaint' : 'label'}
                  maxFontSizeMultiplier={1.4}
                >
                  {Number(day.slice(-2))}
                </Text>
                {marked.includes(day) && <View style={[styles.dot, isEnd && styles.dotOnEnd]} />}
              </View>
            </Pressable>
          );
        })}
      </View>
    </View>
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
  end: { backgroundColor: colors.label },
  dot: { position: 'absolute', bottom: 4, width: 4, height: 4, borderRadius: 2, backgroundColor: colors.labelMuted },
  dotOnEnd: { backgroundColor: colors.cell },
}));
