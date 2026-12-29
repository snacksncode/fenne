import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, View } from 'react-native';
import { capitalize, groupBy } from 'remeda';
import { Failed } from '@/components/native/states';
import { Text } from '@/components/native/text';
import { MARGIN } from '@/constants/design';
import { type MealDTO, useMealsAhead } from '@/data/meals';
import { dayOfMonth, formatDay, formatMonth, getDays, getMonday, getMonthRange, getWeekday, monthsUntil, shiftMonth } from '@/date-tools';
import { useLastError } from '@/hooks/use-last-error';
import { useColors, useMealColors } from '@/hooks/use-styles';
import { useToday } from '@/hooks/use-today';
import { haptics } from '@/lib/haptics';

const CIRCLE = 40;
/** The meals are known only so far. */
const MONTHS = 3;

/** From today until the chosen day, from Monday of this week, one month under another. */
export function Until({ until, onChange }: { until: string; onChange: (day: string) => void }) {
  const { t, i18n } = useTranslation(['shopping', 'common']);
  const today = useToday();
  const { data, error, refetch } = useMealsAhead(today);
  const failure = useLastError(error);

  const monday = getMonday(today);
  const last = shiftMonth(today, Math.max(MONTHS, monthsUntil(until, today) + 1) - 1);
  const months = groupBy(getDays(monday, getMonthRange(last).to), (day) => day.slice(0, 7));
  const meals = groupBy(data ?? [], ({ date }) => date);
  return (
    <View style={s.calendar}>
      <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={s.week}>
        {t('common:weekdays').split(' ').map((name) => <Text key={name} variant="footnote" color="onSurfaceMuted" maxFontSizeMultiplier={1.3} style={s.weekday}>{name}</Text>)}
      </View>
      {Object.entries(months).map(([month, days]) => (
        <View key={month} style={s.month}>
          <Text accessibilityRole="header" variant="headline" style={s.monthName}>{capitalize(formatMonth(days[0], i18n.language, today))}</Text>
          <View style={s.week}>
            <View style={{ width: `${getWeekday(days[0]) * DAY}%` }} />
            {days.map((day) => <Day key={day} day={day} today={today} until={until} meals={meals[day] ?? []} onPress={() => onChange(day)} />)}
          </View>
        </View>
      ))}
      {/* A day can be chosen also without the dots. */}
      {!data && failure && <Failed isSmall error={failure} what={t('menu_not_loaded')} onRetry={refetch} />}
    </View>
  );
}

function Day({ day, today, until, meals, onPress }: { day: string; today: string; until: string; meals: MealDTO[]; onPress: () => void }) {
  const { t, i18n } = useTranslation();
  const c = useColors();
  const colors = useMealColors();
  const isPast = day < today;
  const isChosen = day === until;
  const isToday = day === today;
  const weekday = getWeekday(day);
  const isFirst = isToday || weekday === 0 || day.endsWith('-01');
  const isLast = isChosen || weekday === 6 || getMonthRange(day).to === day;
  const name = [isToday && t('today'), formatDay(day, i18n.language), meals.length > 0 && t('meals', { count: meals.length })].filter(Boolean).join(', ');
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={capitalize(name)}
      accessibilityState={{ selected: isChosen, disabled: isPast }}
      disabled={isPast}
      onPress={() => {
        haptics.select();
        onPress();
      }}
      style={s.day}
    >
      {!isPast && day <= until && until !== today && (
        <View style={[s.band, { backgroundColor: c.marked }, isFirst && s.bandStart, isLast && s.bandEnd]} />
      )}
      {/* Today is on the band, so it is one step stronger. */}
      <View style={[s.circle, { backgroundColor: isChosen ? c.selected : isToday ? c.pillPressed : undefined }]}>
        <Text variant="date" maxFontSizeMultiplier={1.3} style={{ color: isChosen ? c.onSelected : isToday ? c.onPill : isPast ? c.onSurfaceMuted : c.onSurface, opacity: isPast ? 0.6 : 1 }}>{dayOfMonth(day)}</Text>
      </View>
      <View style={s.dots}>
        {meals.slice(0, 5).map(({ id, category }) => <View key={id} style={[s.dot, { backgroundColor: colors[category].onTile }]} />)}
      </View>
    </Pressable>
  );
}

/** The width of a day, in percent. A seventh, but rounded down: on some screens seven full ones were a hair too wide, and Sunday fell under Monday. */
const DAY = 14.28;

const s = StyleSheet.create({
  calendar: { paddingHorizontal: MARGIN - 6, gap: 12 },
  week: { flexDirection: 'row', flexWrap: 'wrap' },
  weekday: { width: `${DAY}%`, textAlign: 'center' },
  month: { gap: 6 },
  monthName: { paddingLeft: 6 },
  day: { width: `${DAY}%`, height: 52, alignItems: 'center', gap: 3 },
  circle: { width: CIRCLE, height: CIRCLE, borderRadius: CIRCLE / 2, alignItems: 'center', justifyContent: 'center' },
  band: { position: 'absolute', top: 0, left: 0, right: 0, height: CIRCLE },
  bandStart: { left: '50%', marginLeft: -CIRCLE / 2, borderTopLeftRadius: CIRCLE / 2, borderBottomLeftRadius: CIRCLE / 2 },
  bandEnd: { right: '50%', marginRight: -CIRCLE / 2, borderTopRightRadius: CIRCLE / 2, borderBottomRightRadius: CIRCLE / 2 },
  dots: { height: 5, flexDirection: 'row', justifyContent: 'center', gap: 3 },
  dot: { width: 5, height: 5, borderRadius: 2.5 },
});
