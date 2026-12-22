import { ChevronLeft, ChevronRight } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import { IconButton } from '@/components/ui/icon-button';
import { Text } from '@/components/ui/text';
import { Touchable } from '@/components/ui/touchable';
import { formatDay, formatMonth, getMonthDays, shiftMonth } from '@/date-tools';
import { createStyles } from '@/hooks/use-styles';
import { useToday } from '@/hooks/use-today';

type Props = {
  /** Any day of the visible month, 2026-12-22. */
  month: string;
  onMonthChange: (month: string) => void;
  onSelect: (day: string) => void;
  /** The chosen day. Without it, today stands out. */
  selected?: string;
  /** How many meals a day has. Up to three dots. */
  meals?: Record<string, number>;
  /** The first and the last day that can be chosen. */
  min?: string;
  max?: string;
};

export function Calendar({ month, onMonthChange, onSelect, selected, meals = {}, min, max }: Props) {
  const { t, i18n } = useTranslation();
  const styles = useStyles();
  const today = useToday();
  const marked = selected ?? today;

  return (
    <View>
      <View style={styles.months}>
        <IconButton
          variant="plain"
          icon={ChevronLeft}
          label={t('previous_month')}
          onPress={() => onMonthChange(shiftMonth(month, -1))}
        />
        <Text variant="heading" accessibilityLiveRegion="polite" style={styles.month}>
          {formatMonth(month, i18n.language)}
        </Text>
        <IconButton
          variant="plain"
          icon={ChevronRight}
          label={t('next_month')}
          onPress={() => onMonthChange(shiftMonth(month, 1))}
        />
      </View>
      <View style={styles.days} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
        {t('weekdays')
          .split(' ')
          .map((weekday) => (
            <Text key={weekday} variant="label" color="textMuted" maxFontSizeMultiplier={1.4} style={styles.weekday}>
              {weekday}
            </Text>
          ))}
      </View>
      <View style={styles.days}>
        {getMonthDays(month).map((day, index) => {
          if (!day) return <View key={index} style={styles.cell} />;
          const count = meals[day] ?? 0;
          const isMarked = day === marked;
          const isDisabled = (!!min && day < min) || (!!max && day > max);
          return (
            <View key={day} style={styles.cell}>
              <Touchable
                haptic="select"
                accessibilityLabel={[formatDay(day, i18n.language), count && t('meals', { count })]
                  .filter(Boolean)
                  .join(', ')}
                accessibilityState={{ selected: isMarked, disabled: isDisabled }}
                disabled={isDisabled}
                onPress={() => onSelect(day)}
                style={[styles.day, isMarked && styles.marked, isDisabled && styles.disabled]}
              >
                <Text variant="strong" color={isMarked ? 'onText' : 'text'} maxFontSizeMultiplier={1.6}>
                  {Number(day.slice(-2))}
                </Text>
                <View style={styles.dots}>
                  {Array.from({ length: Math.min(count, 3) }, (_, dot) => (
                    <View key={dot} style={[styles.dot, isMarked && styles.dotOnMarked]} />
                  ))}
                </View>
              </Touchable>
            </View>
          );
        })}
      </View>
    </View>
  );
}

const useStyles = createStyles((colors) => ({
  months: { flexDirection: 'row', alignItems: 'center', marginHorizontal: -12 },
  month: { flex: 1, textAlign: 'center' },
  days: { flexDirection: 'row', flexWrap: 'wrap', marginHorizontal: -12 },
  weekday: { width: `${100 / 7}%`, textAlign: 'center', paddingVertical: 6 },
  cell: { width: `${100 / 7}%`, minHeight: 54, alignItems: 'center' },
  day: { width: 52, maxWidth: '100%', height: 52, borderRadius: 26, alignItems: 'center', justifyContent: 'center' },
  marked: { backgroundColor: colors.text },
  disabled: { opacity: 0.35 },
  dots: { height: 5, marginTop: 1, flexDirection: 'row', gap: 2 },
  dot: { width: 5, height: 5, borderRadius: 2.5, backgroundColor: colors.mark },
  dotOnMarked: { backgroundColor: colors.onText },
}));
