import { Check } from 'lucide-react-native';
import { useDeferredValue, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import { GestureDetector, useNativeGesture } from 'react-native-gesture-handler';
import Animated, { useAnimatedRef, useReducedMotion, useSharedValue } from 'react-native-reanimated';
import { MovingView } from '@/components/native/moving-view';
import { BETWEEN, layOut } from '@/components/menu/arrange';
import { ArrangeRow, DATE, type Drag, follow, useRowHeight } from '@/components/menu/arrange-row';
import { useArranging } from '@/components/menu/use-arranging';
import { appear } from '@/constants/motion';
import { useMealChanges } from '@/hooks/use-meal-changes';
import { useSaveAndLeave } from '@/hooks/use-save-and-leave';
import { Text } from '@/components/native/text';
import { CloseButton } from '@/components/ui/bars';
import { Footer } from '@/components/ui/footer';
import { BigButton } from '@/components/ui/options';
import { PageHeader, usePageScroll, usePageTop } from '@/components/ui/page';
import { useAskToLeave } from '@/hooks/use-ask-to-leave';
import { useBackButton } from '@/hooks/use-back-button';
import { useEdgeScroll } from '@/hooks/use-edge-scroll';
import { CARD_RADIUS, MARGIN } from '@/constants/design';
import { mealKey, type MealDTO } from '@/data/meals';
import { useRecipes } from '@/data/recipes';
import { dayOfMonth, getWeekday } from '@/date-tools';
import { useCard, useColors } from '@/hooks/use-styles';
import { useToday } from '@/hooks/use-today';
import { go, leave } from '@/lib/navigation';

/** Free under the last day, for the button. */
const FOOTER = 120;
/** How far from the edge of the list the days start to scroll. */
const EDGE = 70;
/** How many days are drawn at once. The rest comes right after. */
const AT_ONCE = 10;

type Props = {
  days: string[];
  /** The one to open on. */
  date: string;
  start: MealDTO[];
  /** The key of the dish that it was opened from. */
  marked?: number;
};

/** All the days under each other, with dishes that can be dragged between them. Nothing is saved until the end. */
export function ArrangeBoard({ days, date, start, marked }: Props) {
  const { t } = useTranslation('meals');
  const c = useColors();
  const { height: screen } = useWindowDimensions();
  const pageTop = usePageTop();
  const row = useRowHeight();
  const { data: recipes } = useRecipes();
  const { move: saveMoves } = useMealChanges();
  const count = days.length;
  const opened = Math.max(0, days.indexOf(date));
  const { shown, held, last, swapped, grab, over, drop, move } = useArranging(start, days);
  const cards = layOut(shown, days, row);
  const end = cards[count - 1]!;
  const drawn = useDeferredValue(count, Math.min(count, opened + AT_ONCE));
  const isMarked = (dish: MealDTO) => dish.id === held?.id || dish.id === swapped || (last === undefined && mealKey(dish.id) === marked);

  const content = pageTop + end.y + end.height + FOOTER;
  /** The day that it was opened from is at the top, and the ones before it are over it. */
  const [startAt] = useState(() => Math.max(0, Math.min(cards[opened]!.y, content - screen)));

  const list = useAnimatedRef<Animated.ScrollView>();
  const scroll = useNativeGesture({});
  const { scrolled: offset, onScroll } = usePageScroll(startAt);
  const active = useSharedValue<number | null>(null);
  const x = useSharedValue(0);
  const y = useSharedValue(0);
  const finger = useSharedValue<number | null>(null);
  const grip = useSharedValue(0);
  const overDay = useSharedValue(0);
  const ends = useSharedValue<number[]>([]);
  const drag: Drag = { row, active, x, y, finger, grip, offset, day: overDay, ends, onDay: over };
  useEffect(() => {
    ends.set(cards.map((card) => card.y + card.height + BETWEEN / 2));
  }, [ends, cards]);

  const edge = useEdgeScroll({
    list, offset, finger, slowness: 7, most: EDGE, end: content - screen,
    top: pageTop + EDGE / 2,
    bottom: screen - FOOTER - EDGE / 2,
    onScroll: (next) => {
      'worklet';
      offset.set(next);
      follow(drag);
    },
  });

  const { isBusy, save } = useSaveAndLeave();
  const askToLeave = useAskToLeave();
  const moves = start.flatMap((meal) => {
    const next = shown.find(({ id }) => id === meal.id)!.date;
    return next === meal.date ? [] : [{ meal, date: next }];
  });
  const finish = () => {
    if (moves.length === 0) return go.back();
    void save(() => saveMoves(moves));
  };
  const close = () => (moves.length === 0 || isBusy ? go.back() : askToLeave({ onSave: finish, onDiscard: leave }));
  useBackButton(true, close);

  return (
    <View onAccessibilityEscape={close} style={{ flex: 1, backgroundColor: c.page }}>
      <GestureDetector gesture={scroll}>
        <Animated.ScrollView
          ref={list}
          onScroll={onScroll}
          scrollEventThrottle={16}
          contentOffset={{ x: 0, y: startAt }}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ height: content, paddingTop: pageTop }}
        >
          <View pointerEvents={isBusy ? 'none' : 'auto'} style={{ height: end.y + end.height }}>
            {cards.slice(0, drawn).map((card, index) => <Day key={days[index]} date={days[index]!} card={card} row={row} isUnder={held?.day === index} isMarked={isMarked} />)}
            {held && (
              <MovingView
                key={`${held.id}-${held.day}`}
                entering={appear}
                style={[
                  s.target,
                  { height: row - 8, top: cards[held.day]!.y + cards[held.day]!.dishes.findIndex((dish) => dish.id === held.id) * row + 4, borderColor: c.active, backgroundColor: c.marked },
                ]}
              />
            )}
            {start.map(({ id }) => {
              const dish = shown.find((one) => one.id === id)!;
              const day = days.indexOf(dish.date);
              if (day >= drawn) return null;
              const card = cards[day]!;
              return (
                <ArrangeRow
                  key={id}
                  dish={dish}
                  recipe={recipes?.find((one) => one.id === dish.recipe_id)}
                  day={day}
                  y={card.y + card.dishes.indexOf(dish) * row}
                  isHeld={held?.id === id}
                  isOnTop={last === id || swapped === id}
                  isMarked={held?.id !== id && isMarked(dish)}
                  drag={drag}
                  scroll={scroll}
                  onGrab={() => {
                    edge.start();
                    grab(id);
                  }}
                  onDrop={(next) => {
                    edge.stop();
                    drop(id, next);
                  }}
                  onMove={(next) => days[next] && move(id, next)}
                />
              );
            })}
          </View>
        </Animated.ScrollView>
      </GestureDetector>
      <PageHeader isCompact title={t('arrange')} scrolled={offset} right={<CloseButton onPress={close} />} />
      <Footer><BigButton text={t('done')} Icon={Check} isBusy={isBusy} onPress={finish} style={{ flex: 1 }} /></Footer>
    </View>
  );
}

type DayProps = {
  date: string;
  card: ReturnType<typeof layOut>[number];
  row: number;
  /** The held dish is over it. */
  isUnder: boolean;
  isMarked: (dish: MealDTO) => boolean;
};

/** Its date and its card, without the dishes: they lie above all the days, so that they can move from one to another. */
function Day({ date, card: { y, height, dishes }, row, isUnder, isMarked }: DayProps) {
  const { t } = useTranslation();
  const c = useColors();
  const filled = useCard();
  const isStill = useReducedMotion();
  const color = isUnder ? 'accent' : undefined;
  const name = date === useToday() ? t('today') : t('weekdays').split(' ')[getWeekday(date)];
  return (
    <Animated.View style={[s.day, { height, transform: [{ translateY: y }], transitionProperty: ['transform', 'height'], transitionDuration: isStill ? 0 : 240, transitionTimingFunction: 'ease-out' }]}>
      <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={[s.date, { height: row }]}>
        <Text variant="date" color={color ?? 'onSurface'} maxFontSizeMultiplier={1.5}>{dayOfMonth(date)}</Text>
        <Text variant="footnote" color={color ?? 'onSurfaceMuted'} maxFontSizeMultiplier={1.5}>{name}</Text>
      </View>
      {/* An empty day is only an outline, and without dashes: those are only for the place that waits for the held dish. */}
      <View style={[s.card, dishes.length ? filled : { borderColor: c.divider }]}>
        {dishes.map((dish, line) =>
          line === 0 || isMarked(dish) || isMarked(dishes[line - 1]!) ? null : <View key={dish.id} style={[s.line, { top: line * row - 1, backgroundColor: c.divider }]} />
        )}
      </View>
    </Animated.View>
  );
}

const s = StyleSheet.create({
  day: { position: 'absolute', left: MARGIN, right: MARGIN, top: 0, flexDirection: 'row' },
  date: { width: DATE, justifyContent: 'center' },
  card: { flex: 1, borderWidth: 1, borderRadius: CARD_RADIUS, borderCurve: 'continuous' },
  line: { position: 'absolute', left: 75, right: 16, height: 1 },
  target: { position: 'absolute', left: MARGIN + DATE + 4, right: MARGIN + 4, borderRadius: 20, borderCurve: 'continuous', borderWidth: 1.5, borderStyle: 'dashed' },
});
