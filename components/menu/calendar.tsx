import { memo, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, useWindowDimensions, View, type ViewStyle } from 'react-native';
import Animated, { type AnimatedStyle, Extrapolation, interpolate, type SharedValue, useAnimatedStyle } from 'react-native-reanimated';
import { capitalize } from 'remeda';
import type { ByDay } from '@/components/menu/use-menu-months';
import { Text } from '@/components/native/text';
import { MARGIN } from '@/constants/design';
import type { MealDTO } from '@/data/meals';
import { dayOfMonth, firstDayOf, formatDay, fromDayNumber, monthOfDay, toDayNumber, weekOfDay, weeksOfMonth } from '@/date-tools';
import { useColors, useMealColors } from '@/hooks/use-styles';
import { useToday } from '@/hooks/use-today';

// Days, weeks and months are the numbers from `date-tools`.

const TILE = 42;
const TILE_TOP = 2;
/** The dates have little space, so they grow less than the other texts. A long press shows them large. */
const MOST = 1.35;
export const WEEK_ROW = 60;
export const MOST_WEEKS = 6;
const WEEK = [0, 1, 2, 3, 4, 5, 6];
const MOST_DOTS = 5;

/** The number in the first circle stands on the margin of the screen. */
const cellsIn = (width: number) => {
  'worklet';
  const side = ((2 * MARGIN - width / 14) * 7) / 6;
  return { side, cell: (width - 2 * side) / 7 };
};
const useCells = () => {
  const { width } = useWindowDimensions();
  return { width, ...cellsIn(width) };
};
/** Where the column of a day begins. */
const columnOf = (day: number, width: number) => {
  'worklet';
  const { side, cell } = cellsIn(width);
  return side + (day - weekOfDay(day) * 7) * cell;
};

/** From one day to another, both on the strip. `part` is how much of the way is behind. */
export type Way = { from: number; to: number; part: number };

/** A day so far away that the weeks between are not drawn slides in like the next one. */
const placeOfWeek = (week: number, { from, to, part }: Way) => {
  'worklet';
  const [first, last] = [weekOfDay(from), weekOfDay(to)];
  const step = Math.sign(last - first);
  const isFar = Math.abs(last - first) > 1;
  const place = week === first ? 0 : week === last ? step : isFar ? 2 : week - first;
  return place - step * part;
};

/** The chosen day is a full circle. Today has a soft orange circle when another day is chosen. */
function DayNumber({ day, isChosen }: { day: number; isChosen: boolean }) {
  const c = useColors();
  const isToday = toDayNumber(useToday()) === day;
  return (
    <View style={[s.tile, isToday && !isChosen && { backgroundColor: c.marked }]}>
      <Text variant="date" maxFontSizeMultiplier={MOST} style={{ color: isChosen ? c.onSelected : c.onSurface }}>{dayOfMonth(fromDayNumber(day))}</Text>
    </View>
  );
}

function Dots({ meals = [] }: { meals?: MealDTO[] }) {
  const colors = useMealColors();
  return (
    <View style={s.dots}>
      {meals.slice(0, MOST_DOTS).map(({ category }, index) => (
        <View key={index} style={[s.dot, { backgroundColor: colors[category].onTile }]} />
      ))}
    </View>
  );
}

type DayProps = { day: number; meals?: MealDTO[]; isChosen: boolean; onPick: (day: number) => void };
function DayButton({ day, meals, isChosen, onPick, children }: DayProps & { children: ReactNode }) {
  const { t, i18n } = useTranslation();
  const c = useColors();
  const isToday = toDayNumber(useToday()) === day;
  const name = [isToday && t('today'), formatDay(fromDayNumber(day), i18n.language)].filter(Boolean).join(', ');
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={capitalize(meals?.length ? `${name}, ${t('meals', { count: meals.length })}` : name)}
      accessibilityState={{ selected: isChosen }}
      accessibilityShowsLargeContentViewer
      accessibilityLargeContentTitle={capitalize(name)}
      onPress={() => onPick(day)}
      style={s.day}
    >
      {({ pressed }) => (
        <>
          {children}
          {/* It lies on the number, so the number has to show through. */}
          {pressed && !isChosen && <View style={[s.tile, s.pressed, { backgroundColor: c.pressedOver }]} />}
        </>
      )}
    </Pressable>
  );
}

/** Its number is in the strip itself, under this. */
const StripDay = memo(function StripDay(props: DayProps) {
  return <DayButton {...props}><View style={{ paddingTop: TILE + 4 }}><Dots meals={props.meals} /></View></DayButton>;
});

/** `outside` is the style of a day of another month. */
const MonthDay = memo(function MonthDay({ outside, ...props }: DayProps & { outside?: AnimatedStyle<ViewStyle> }) {
  const { selected } = useColors();
  return (
    <DayButton {...props}>
      <Animated.View style={[{ alignItems: 'center', gap: 4 }, !props.isChosen && outside]}>
        <View style={{ borderRadius: TILE / 2, backgroundColor: props.isChosen ? selected : undefined }}><DayNumber day={props.day} isChosen={props.isChosen} /></View>
        <Dots meals={props.meals} />
      </Animated.View>
    </DayButton>
  );
});

export function Weekdays() {
  const { t } = useTranslation();
  const { side } = useCells();
  return (
    <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={[s.weekdays, { paddingHorizontal: side }]}>
      {t('weekdays').split(' ').map((name) => (
        <Text key={name} variant="footnote" color="onSurfaceMuted" numberOfLines={1} maxFontSizeMultiplier={MOST} style={{ flex: 1, textAlign: 'center' }}>{name}</Text>
      ))}
    </View>
  );
}

/** Seven columns that slide with the strip. */
function Week({ week, way, isAway, children }: { week: number; way: SharedValue<Way>; isAway: boolean; children: (day: number) => ReactNode }) {
  const { width, side } = useCells();
  const place = useAnimatedStyle(() => ({ transform: [{ translateX: placeOfWeek(week, way.get()) * width }] }));
  return (
    <Animated.View
      accessibilityElementsHidden={isAway}
      importantForAccessibility={isAway ? 'no-hide-descendants' : 'auto'}
      style={[s.week, { width, paddingHorizontal: side }, place]}
    >
      {WEEK.map((index) => children(week * 7 + index))}
    </Animated.View>
  );
}

const Numbers = memo(function Numbers({ week, way, isChosen }: { week: number; way: SharedValue<Way>; isChosen: boolean }) {
  return (
    <Week week={week} way={way} isAway>
      {(day) => <View key={day} style={{ flex: 1, alignItems: 'center' }}><DayNumber day={day} isChosen={isChosen} /></View>}
    </Week>
  );
});

type Props = { byDay: ByDay; chosen: number; onPick: (day: number) => void };

/** The full circle is a window onto the same numbers in the opposite color, so they change color exactly at its edge. */
export function Strip({ weeks, byDay, chosen, way, onPick }: Props & { weeks: number[]; way: SharedValue<Way> }) {
  const c = useColors();
  const { width, cell } = useCells();
  const inset = (cell - TILE) / 2;
  const tile = useAnimatedStyle(() => ({ transform: [{ translateX: markAt(way.get(), width) + inset }] }));
  const inside = useAnimatedStyle(() => ({ transform: [{ translateX: -markAt(way.get(), width) - inset }] }));
  return (
    <View style={{ width, height: WEEK_ROW }}>
      <View pointerEvents="none" style={[StyleSheet.absoluteFill, { top: TILE_TOP }]}>
        {weeks.map((week) => <Numbers key={week} week={week} way={way} isChosen={false} />)}
        <Animated.View style={[s.tile, { overflow: 'hidden', alignItems: 'flex-start', backgroundColor: c.selected }, tile]}>
          <Animated.View style={[{ width, height: TILE }, inside]}>
            {weeks.map((week) => <Numbers key={week} week={week} way={way} isChosen />)}
          </Animated.View>
        </Animated.View>
      </View>
      {weeks.map((week) => (
        <Week key={week} week={week} way={way} isAway={week !== weekOfDay(chosen)}>
          {(day) => <StripDay key={day} day={day} meals={byDay[fromDayNumber(day)]} isChosen={day === chosen} onPick={onPick} />}
        </Week>
      ))}
    </View>
  );
}
const markAt = ({ from, to, part }: Way, width: number) => {
  'worklet';
  const start = columnOf(from, width);
  return start + (columnOf(to, width) - start) * part;
};

/** A week of a month. All of them come out from under the chosen one as the month opens, so nothing is ever cut at an edge, and the chosen one only moves to its place. */
function MonthWeek({ week, row, day, open, children }: { week: number; row: number; day: SharedValue<number>; open: SharedValue<number>; children: ReactNode }) {
  const { side } = useCells();
  const place = useAnimatedStyle(() => ({
    opacity: weekOfDay(day.get()) === week ? 1 : interpolate(open.get(), [0.6, 1], [0, 1], Extrapolation.CLAMP),
    transform: [{ translateY: row * WEEK_ROW * open.get() }],
  }));
  return <Animated.View style={[s.week, { width: '100%', paddingHorizontal: side }, place]}>{children}</Animated.View>;
}

type MonthProps = Props & { month: number; isShown: boolean; /** The month in view. */ page: SharedValue<number>; open: SharedValue<number>; /** The chosen one, also before React knows it. */ day: SharedValue<number> };

/** The chosen week stands exactly where the strip does while it is closed, so that one can replace the other. */
export function Month({ month, isShown, byDay, chosen, page, open, day: chosenDay, onPick }: MonthProps) {
  const { width } = useCells();
  const place = useAnimatedStyle(() => ({ transform: [{ translateX: (month - page.get()) * width }] }));
  const outside = useAnimatedStyle(() => ({ opacity: interpolate(open.get(), [0, 1], [1, 0.4]) }));
  const first = weekOfDay(firstDayOf(month));
  return (
    <Animated.View
      accessibilityElementsHidden={!isShown}
      importantForAccessibility={isShown ? 'auto' : 'no-hide-descendants'}
      style={[s.month, { width, height: WEEK_ROW * MOST_WEEKS }, place]}
    >
      {Array.from({ length: weeksOfMonth(month) }, (_, week) => (
        <MonthWeek key={week} week={first + week} row={week} day={chosenDay} open={open}>
          {WEEK.map((index) => {
            const day = (first + week) * 7 + index;
            return <MonthDay key={day} day={day} meals={byDay[fromDayNumber(day)]} isChosen={day === chosen} outside={monthOfDay(day) === month ? undefined : outside} onPick={onPick} />;
          })}
        </MonthWeek>
      ))}
    </Animated.View>
  );
}

const s = StyleSheet.create({
  tile: { width: TILE, height: TILE, borderRadius: TILE / 2, alignItems: 'center', justifyContent: 'center' },
  pressed: { position: 'absolute', top: TILE_TOP },
  day: { flex: 1, paddingTop: TILE_TOP, alignItems: 'center' },
  dots: { height: 5, flexDirection: 'row', justifyContent: 'center', gap: 3 },
  dot: { width: 5, height: 5, borderRadius: 2.5 },
  weekdays: { minHeight: 28, paddingTop: 9, flexDirection: 'row' },
  week: { position: 'absolute', top: 0, left: 0, height: WEEK_ROW, flexDirection: 'row' },
  month: { position: 'absolute', top: 0, left: 0 },
});
