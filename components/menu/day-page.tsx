import { type ComponentRef, memo, useEffect, useEffectEvent, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import { RefreshControl, ScrollView } from 'react-native-gesture-handler';
import Animated, { LayoutAnimationConfig, useReducedMotion } from 'react-native-reanimated';
import { capitalize, isDeepEqual, sortBy } from 'remeda';
import { MovingView, Still } from '@/components/native/moving-view';
import { DishCard, FreeTime, WaitingDish } from '@/components/menu/dish-card';
import type { Raised } from '@/components/menu/dish-options';
import type { DayFailure } from '@/components/menu/use-menu-months';
import { Failed } from '@/components/native/states';
import { Text } from '@/components/native/text';
import { useTabsBottom } from '@/components/ui/bars';
import { usePageScroll } from '@/components/ui/page';
import { usePull } from '@/components/ui/pull';
import { useTimersHeight } from '@/components/ui/timers';
import { BAR_GAP, BAR_HEIGHT, MARGIN, TAB_BAR_HEIGHT } from '@/constants/design';
import { comesGlass, goes, moving } from '@/constants/motion';
import { CATEGORIES, mealKey, type MealDTO } from '@/data/meals';
import { type MealCategory, useRecipe } from '@/data/recipes';
import { formatDay, formatWeekday } from '@/date-tools';
import { useToday } from '@/hooks/use-today';
import { haptics } from '@/lib/haptics';
import { go } from '@/lib/navigation';
import { useTabAgain } from '@/lib/tab-signals';

const DayScroll = Animated.createAnimatedComponent(ScrollView);
/** Over the name of the day. */
const TOP = 14;

/** The main meals of a day. Each has its place also before there is a dish for it. */
const MAIN: MealCategory[] = ['breakfast', 'lunch', 'dinner'];

/** The dishes and the free times between them, in the order of a day. A day that is over only gets what it does not have when it has nothing. */
function placesOf(meals: MealDTO[], isAhead: boolean): (MealDTO | MealCategory)[] {
  const free = isAhead || meals.length === 0 ? MAIN.filter((time) => !meals.some(({ category }) => category === time)) : [];
  return sortBy([...meals, ...free], (one) => CATEGORIES.indexOf(typeof one === 'string' ? one : one.category));
}

type Props = {
  date: string;
  /** Missing until they are known. */
  meals?: MealDTO[];
  failure?: DayFailure;
  /** The key of the dish that is above the dimmed screen, so its place is empty. */
  hidden?: number;
  onRaise: (raised: Raised) => void;
};

/** One day. It scrolls by itself. */
export const DayPage = memo(function DayPage({ date, meals, failure, hidden, onRaise }: Props) {
  const { t, i18n } = useTranslation('meals');
  const { height: screen } = useWindowDimensions();
  const dock = useTabsBottom() + TAB_BAR_HEIGHT + BAR_GAP + BAR_HEIGHT + 16 + useTimersHeight();
  const today = useToday();
  const isToday = today === date;
  const page = useRef<ComponentRef<typeof View>>(null);
  const list = useRef<ComponentRef<typeof ScrollView>>(null);
  const contentHeight = useRef(0);
  const { scrolled, onScroll } = usePageScroll();
  const { pot, refreshControl } = usePull({ scrolled, from: 0, to: TOP, Control: RefreshControl });
  /** The dishes that were here when the day was first seen. */
  const known = useRef<Set<number>>(undefined);

  const isStill = useReducedMotion();
  useTabAgain('menu', () => {
    if (isToday) list.current?.scrollTo({ y: 0, animated: !isStill });
  });

  /** Scrolls so that a whole card is seen. Tells how far, from where the card is in the window. */
  const bringIn = (y: number, height: number, done?: (by: number) => void) =>
    page.current?.measureInWindow((_x, top, _width, pageHeight) => {
      const offset = scrolled.get();
      const lowest = screen - dock;
      const by = y + height > lowest ? Math.min(y + height - lowest, y - top) : Math.min(0, y - top);
      const next = Math.max(0, Math.min(offset + by, contentHeight.current - pageHeight));
      if (next !== offset) list.current?.scrollTo({ y: next, animated: !isStill });
      done?.(next - offset);
    });
  /** A dish that has just been added comes into view. */
  const bringNew = (key: number, y: number, height: number) => {
    if (!known.current) known.current = new Set(meals?.map(({ id }) => mealKey(id)));
    if (known.current.has(key)) return;
    known.current.add(key);
    bringIn(y, height);
  };

  return (
    <View ref={page} collapsable={false} style={{ flex: 1 }}>
      {pot}
      <DayScroll
        ref={list}
        refreshControl={refreshControl}
        showsVerticalScrollIndicator={false}
        scrollEventThrottle={16}
        onScroll={onScroll}
        onContentSizeChange={(_, height) => { contentHeight.current = height; }}
        contentContainerStyle={{ paddingHorizontal: MARGIN, paddingTop: TOP, paddingBottom: dock }}
      >
        <View style={s.title}>
          <Text variant="title2" accessibilityRole="header" accessibilityLabel={formatDay(date, i18n.language)}>{capitalize(formatWeekday(date, i18n.language))}</Text>
          {isToday && <Text variant="subheadline" color="onSurfaceMuted">{t('today')}</Text>}
        </View>
        {/* Another key, so that what has just been loaded does not move in. */}
        <View key={meals ? 'known' : 'unknown'} style={{ paddingTop: 12, gap: 12 }}>
          {!meals && failure && <Failed isSmall error={failure.error} what={t('not_loaded')} onRetry={failure.retry} />}
          {!meals && !failure && <WaitingDish />}
          <Still><LayoutAnimationConfig skipExiting>
            {meals && placesOf(meals, date >= today).map((place) => {
              if (typeof place === 'string') {
                return (
                  <MovingView key={place} entering={comesGlass} exiting={goes} layout={moving}>
                    <FreeTime category={place} onPress={() => go.addDish(date, { category: place })} />
                  </MovingView>
                );
              }
              const key = mealKey(place.id);
              return (
                <MovingView key={key} entering={comesGlass} exiting={goes} layout={moving}>
                  <Dish meal={place} isHidden={hidden === key} onRaise={onRaise} onPlaced={(y, height) => bringNew(key, y, height)} bringIn={bringIn} />
                </MovingView>
              );
            })}
          </LayoutAnimationConfig></Still>
        </View>
      </DayScroll>
    </View>
  );
}, isDeepEqual);

type DishProps = {
  meal: MealDTO;
  isHidden: boolean;
  onRaise: (raised: Raised) => void;
  onPlaced: (y: number, height: number) => void;
  bringIn: (y: number, height: number, done: (by: number) => void) => void;
};

/** When a change is refused at once, nothing in the day changes. */
const LONGEST_WAIT = 400;

/** The dots and a long press do the same. */
function Dish({ meal, isHidden, onRaise, onPlaced, bringIn }: DishProps) {
  const { data: recipe, dataUpdatedAt } = useRecipe(meal.recipe_id ?? 0);
  // A deleted recipe leaves its name here, but there is nothing to open. Before the recipes are on the phone it is not
  // known to be deleted, and its screen waits for them.
  const canOpen = meal.recipe_id !== null && (!!recipe || dataUpdatedAt === 0);
  const place = useRef<ComponentRef<typeof View>>(null);
  const settling = useRef<() => void>(undefined);
  const measure = (done: (y: number, height: number) => void) => place.current?.measureInWindow((_x, y, _width, height) => done(y, height));

  const onMoved = useEffectEvent(() => settling.current?.());
  // Another time of the day can be another place in the day.
  useEffect(() => onMoved(), [meal.category]);

  const raise = (isHeld = false) =>
    measure((y, height) =>
      onRaise({
        meal,
        recipe,
        isHeld,
        y,
        height,
        settle: (done) => {
          const finish = () => {
            if (settling.current !== finish) return;
            settling.current = undefined;
            requestAnimationFrame(() => {
              if (place.current) measure((next, tall) => bringIn(next, tall, (by) => done(next - by)));
              else done(y);
            });
          };
          settling.current = finish;
          setTimeout(finish, LONGEST_WAIT);
        },
      })
    );
  return (
    <View ref={place} collapsable={false} onLayout={() => measure(onPlaced)} style={{ opacity: isHidden ? 0 : 1 }}>
      <DishCard
        name={meal.name.trim()}
        category={meal.category}
        recipe={recipe}
        // With the meal the recipe has its name before it is fetched.
        to={canOpen ? `/recipe/${meal.recipe_id}?meal=${meal.id}&date=${meal.date}` : undefined}
        onPress={canOpen ? undefined : () => raise()}
        onLongPress={() => {
          haptics.tap();
          raise();
        }}
        onMore={() => raise(true)}
      />
    </View>
  );
}

const s = StyleSheet.create({
  title: { minHeight: 28, flexDirection: 'row', alignItems: 'baseline', gap: 8 },
});
