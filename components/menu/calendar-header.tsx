import { CalendarDays, ChevronDown } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import { GestureDetector } from 'react-native-gesture-handler';
import Animated, { useAnimatedStyle } from 'react-native-reanimated';
import { capitalize } from 'remeda';
import { Month, MOST_WEEKS, Strip, WEEK_ROW, Weekdays } from '@/components/menu/calendar';
import type { DayPager } from '@/components/menu/use-day-pager';
import type { ByDay } from '@/components/menu/use-menu-months';
import { Text } from '@/components/native/text';
import { Touch } from '@/components/native/touch';
import { ProfileButton } from '@/components/ui/page';
import { MARGIN } from '@/constants/design';
import { firstDayOf, formatMonth, fromDayNumber, weekOfDay, weeksOfMonth } from '@/date-tools';
import { useColors } from '@/hooks/use-styles';

/** The name of the month, and under it the week of the chosen day, which opens into the whole month. */
export function CalendarHeader({ pager, today, byDay }: { pager: DayPager; today: string; byDay: ByDay }) {
  const { t, i18n } = useTranslation(['meals', 'common']);
  const c = useColors();
  const { width } = useWindowDimensions();
  const { shown, isOpen, month, drawnMonths, page, open, day, way, gestures, jump, turn, turnBy } = pager;

  const frame = useAnimatedStyle(() => {
    const first = Math.floor(page.get());
    const [one, next] = [weeksOfMonth(first), weeksOfMonth(first + 1)];
    const whole = one + (next - one) * (page.get() - first);
    return { height: WEEK_ROW * (1 + (whole - 1) * open.get()) };
  });
  const strip = useAnimatedStyle(() => ({ opacity: open.get() > 0.001 ? 0 : 1 }));
  const months = useAnimatedStyle(() => ({ opacity: open.get() > 0.001 ? 1 : 0 }));
  const arrow = useAnimatedStyle(() => ({ transform: [{ rotate: `${open.get() * 180}deg` }] }));

  const week = weekOfDay(shown.day);
  const stripWeeks = [...new Set([week - 1, week, week + 1, weekOfDay(shown.before)])];

  const name = capitalize(formatMonth(fromDayNumber(isOpen ? firstDayOf(month) : shown.day), i18n.language, today));
  /** For a screen reader, which cannot swipe the calendar. */
  const ways = [
    { name: 'before', label: isOpen ? t('common:previous_month') : t('previous_week') },
    { name: 'next', label: isOpen ? t('common:next_month') : t('next_week') },
  ];

  return (
    <GestureDetector gesture={gestures.pull}>
      <View style={{ borderBottomWidth: 1, borderColor: c.divider }}>
        <View style={s.header}>
          <Touch
            accessibilityLabel={`${name}, ${t(isOpen ? 'show_week' : 'show_month')}`}
            accessibilityState={{ expanded: isOpen }}
            accessibilityActions={ways}
            onAccessibilityAction={({ nativeEvent }) => turnBy(nativeEvent.actionName === 'next' ? 1 : -1)}
            onPress={() => turn(!isOpen)}
            containerStyle={{ flexShrink: 1 }}
            style={s.month}
          >
            <CalendarDays size={28} color={c.active} strokeWidth={2.3} style={s.sign} />
            <Text variant="title" numberOfLines={1} style={{ flexShrink: 1 }}>{name}</Text>
            <Animated.View style={[{ marginTop: 3 }, arrow]}>
              <ChevronDown size={24} color={c.onSurfaceMuted} strokeWidth={2.4} />
            </Animated.View>
          </Touch>
          <ProfileButton />
        </View>
        <Weekdays />
        <GestureDetector gesture={gestures.weeks}>
          <Animated.View style={[{ overflow: 'hidden' }, frame]}>
            <Animated.View pointerEvents={isOpen ? 'auto' : 'none'} style={[s.weeks, { width, height: WEEK_ROW * MOST_WEEKS }, months]}>
              {drawnMonths.map((one) => (
                <Month key={one} month={one} isShown={isOpen && one === month} byDay={byDay} chosen={shown.day} page={page} open={open} day={day} onPick={jump} />
              ))}
            </Animated.View>
            <Animated.View
              pointerEvents={isOpen ? 'none' : 'auto'}
              accessibilityElementsHidden={isOpen}
              importantForAccessibility={isOpen ? 'no-hide-descendants' : 'auto'}
              style={[s.weeks, strip]}
            >
              <Strip weeks={stripWeeks} byDay={byDay} chosen={shown.day} way={way} onPick={jump} />
            </Animated.View>
          </Animated.View>
        </GestureDetector>
        <View style={s.handle}>
          <View style={{ width: 36, height: 4, borderRadius: 2, backgroundColor: c.outline }} />
        </View>
      </View>
    </GestureDetector>
  );
}

const s = StyleSheet.create({
  header: { minHeight: 44, marginHorizontal: MARGIN, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  month: { minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: 6 },
  sign: { marginRight: 4 },
  weeks: { position: 'absolute', top: 0, left: 0 },
  handle: { height: 16, alignItems: 'center', justifyContent: 'center' },
});
