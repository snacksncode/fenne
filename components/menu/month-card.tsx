import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, View } from 'react-native';
import { Directions, GestureDetector, useCompetingGestures, useFlingGesture } from 'react-native-gesture-handler';
import { capitalize, countBy } from 'remeda';
import { CELL_RADIUS, INSET } from '@/components/native/section';
import { SystemIcon } from '@/components/native/system-icon';
import { Text } from '@/components/native/text';
import { useMeals } from '@/data/meals';
import { formatDay, formatMonth, getMonthDays, getMonthRange, shiftMonth } from '@/date-tools';
import { createStyles } from '@/hooks/use-styles';
import { useToday } from '@/hooks/use-today';
import { haptics } from '@/lib/haptics';

type Props = {
  /** The day that is chosen now. */
  selected?: string;
  onSelect: (day: string) => void;
};

const MOST_CELLS = 6 * 7;

/** A month like in the system's calendar. A dot is under every day with a meal. */
export function Month({ selected, onSelect }: Props) {
  const { t, i18n } = useTranslation();
  const styles = useStyles();
  const today = useToday();
  const [month, setMonth] = useState(selected ?? today);
  const { from, to } = getMonthRange(month);
  const { data: meals = [] } = useMeals(from, to);
  const planned = countBy(meals, ({ date }) => date);

  const turn = (by: number) => {
    haptics.select();
    setMonth((current) => shiftMonth(current, by));
  };
  const swipe = useCompetingGestures(
    useFlingGesture({ direction: Directions.LEFT, runOnJS: true, onActivate: () => turn(1) }),
    useFlingGesture({ direction: Directions.RIGHT, runOnJS: true, onActivate: () => turn(-1) })
  );
  const arrow = (label: string, by: number, name: { ios: 'chevron.backward' | 'chevron.forward'; android: 'chevron_left' | 'chevron_right' }) => (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={() => turn(by)}
      style={({ pressed }) => [styles.arrow, pressed && styles.pressed]}
    >
      <SystemIcon of={name} color="tint" weight="semibold" />
    </Pressable>
  );
  // Every month is equally high, so that nothing moves under the finger.
  const cells = [...getMonthDays(month), ...Array<null>(MOST_CELLS).fill(null)].slice(0, MOST_CELLS);
  return (
    <GestureDetector gesture={swipe}>
      <View style={styles.card}>
        <View style={styles.top}>
          <Text variant="headline" accessibilityRole="header" accessibilityLiveRegion="polite" style={styles.month}>
            {capitalize(formatMonth(month, i18n.language))}
          </Text>
          {arrow(t('previous_month'), -1, { ios: 'chevron.backward', android: 'chevron_left' })}
          {arrow(t('next_month'), 1, { ios: 'chevron.forward', android: 'chevron_right' })}
        </View>
        <View style={styles.days} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
          {t('weekdays')
            .split(' ')
            .map((weekday) => (
              <Text key={weekday} variant="footnote" color="labelMuted" maxFontSizeMultiplier={1.6} style={styles.weekday}>
                {weekday}
              </Text>
            ))}
        </View>
        <View style={styles.days}>
          {cells.map((day, index) => {
            if (!day) return <View key={index} style={styles.cell} />;
            const isSelected = day === selected;
            const isToday = day === today;
            return (
              <Pressable
                key={day}
                accessibilityRole="button"
                accessibilityLabel={[formatDay(day, i18n.language), planned[day] && t('meals', { count: planned[day] })].filter(Boolean).join(', ')}
                accessibilityState={{ selected: isSelected }}
                onPress={() => {
                  haptics.tap();
                  onSelect(day);
                }}
                style={styles.cell}
              >
                {({ pressed }) => (
                  <>
                    <View style={[styles.day, isToday && styles.today, isSelected && styles.selected, pressed && !isSelected && styles.pressed]}>
                      <Text
                        variant={isSelected || isToday ? 'headline' : 'body'}
                        color={isSelected ? 'cell' : 'label'}
                        maxFontSizeMultiplier={1.6}
                      >
                        {Number(day.slice(-2))}
                      </Text>
                    </View>
                    <View style={[styles.dot, !!planned[day] && styles.planned]} />
                  </>
                )}
              </Pressable>
            );
          })}
        </View>
      </View>
    </GestureDetector>
  );
}

const useStyles = createStyles((colors) => ({
  card: {
    marginTop: 20,
    marginHorizontal: INSET,
    paddingTop: 6,
    paddingBottom: 10,
    paddingHorizontal: 10,
    borderRadius: CELL_RADIUS,
    borderCurve: 'continuous',
    backgroundColor: colors.cell,
  },
  top: { flexDirection: 'row', alignItems: 'center' },
  month: { flex: 1, paddingLeft: 10 },
  arrow: { width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center' },
  days: { flexDirection: 'row', flexWrap: 'wrap' },
  weekday: { width: `${100 / 7}%`, textAlign: 'center', paddingVertical: 4 },
  cell: { width: `${100 / 7}%`, height: 50, alignItems: 'center' },
  day: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  today: { backgroundColor: colors.control },
  selected: { backgroundColor: colors.label },
  pressed: { backgroundColor: colors.cellPressed },
  dot: { width: 5, height: 5, marginTop: 2, borderRadius: 2.5 },
  planned: { backgroundColor: colors.labelFaint },
}));
