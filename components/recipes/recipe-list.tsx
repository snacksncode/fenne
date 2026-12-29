import { Star } from 'lucide-react-native';
import { type ComponentProps, type ReactElement, memo, type Ref, useEffect, useImperativeHandle, useLayoutEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { type ScrollViewInstance, useWindowDimensions, View } from 'react-native';
import Animated, { type ScrollHandlerProcessed, type SharedValue, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { isDeepEqual } from 'remeda';
import { MOST } from '@/components/native/text';
import { inColumns, inRows, type Placed } from '@/components/recipes/columns';
import { type Pick as Picking, RecipeCard } from '@/components/recipes/recipe-card';
import { RowCard } from '@/components/recipes/row-card';
import { type DishGroup, type DishRow, rowsOf } from '@/components/recipes/recipe-groups';
import type { DishTime } from '@/components/ui/dish-paper';
import { GroupTitle } from '@/components/ui/group-title';
import { mealIcons } from '@/components/ui/meal-icons';
import { KeyboardScroll } from '@/components/ui/keyboard-scroll';
import { useMoved } from '@/hooks/use-moved';
import { MARGIN } from '@/constants/design';
import { check } from '@/constants/motion';
import type { MealCategory } from '@/data/recipes';
import { useColors, useMealColors } from '@/hooks/use-styles';
import type { RecipeLayout } from '@/lib/recipe-layout';

export type RecipeListRef = { toTop: (isAnimated: boolean) => void };

function Heading({ heading }: { heading: NonNullable<DishGroup['heading']> }) {
  const { t } = useTranslation('recipes');
  const c = useColors();
  const meals = useMealColors();
  if (heading === 'other') return <GroupTitle isLarge>{t('other')}</GroupTitle>;
  if (heading !== 'suggested') {
    const Icon = mealIcons[heading];
    return <GroupTitle isLarge kind={{ sign: <Icon size={22} color={meals[heading].onTile} strokeWidth={2.2} /> }}>{t(`many.${heading}`)}</GroupTitle>;
  }
  return <GroupTitle isLarge kind={{ sign: <Star size={21} color={c.accentIcon} fill={c.accentIcon} /> }}>{t('suggested')}</GroupTitle>;
}

export type RecipeListProps = {
  ref?: Ref<RecipeListRef>;
  layout: RecipeLayout;
  groups: DishGroup[];
  /** Other cards are shown from the top. */
  choice: string;
  /** The time that was chosen. A card without a photo or any known ingredient has its color. */
  time?: MealCategory | null;
  /** What a name was found by. */
  query: string;
  scrolled: SharedValue<number>;
  onScroll: ScrollHandlerProcessed;
  /** Over the first heading and under the last card. */
  top: number;
  bottom: number;
  /** As in a `KeyboardScroll`. */
  covered: number;
  pick?: Picking;
  refreshControl?: ComponentProps<typeof KeyboardScroll>['refreshControl'];
  /** In the place of the cards when there are none. */
  empty?: ReactElement;
};

/** The recipes as cards, in two columns or one under another. For a page and for the sheet that adds a dish. */
export function RecipeList({ ref, layout, groups, choice, time, query, scrolled, onScroll, top, bottom, covered, pick, refreshControl, empty }: RecipeListProps) {
  const own = useRef<ScrollViewInstance>(null);
  const seen = useSharedValue(1);
  const isFirst = useRef(true);
  const { width, height: screen, fontScale } = useWindowDimensions();
  const rows = rowsOf(groups);
  const { placed, height } = (layout === 'list' ? inRows : inColumns)(rows, width - 2 * MARGIN, Math.min(fontScale, MOST.cardDish));
  // Only the cards near the screen, because a cookbook can have hundreds.
  const moved = useMoved(scrolled);
  useImperativeHandle(ref, () => ({ toTop: (animated) => own.current?.scrollTo({ y: 0, animated }) }));
  // It is done once the other cards are there, so the old ones are not seen in the wrong place.
  useLayoutEffect(() => {
    if (!isFirst.current) own.current?.scrollTo({ y: 0, animated: false });
  }, [choice]);
  useEffect(() => {
    if (!isFirst.current) {
      seen.set(0);
      seen.set(withTiming(1, check));
    }
    isFirst.current = false;
  }, [choice, seen]);
  const fade = useAnimatedStyle(() => ({ opacity: seen.get() }));
  return (
    <Animated.View style={[{ flex: 1 }, fade]}>
      <KeyboardScroll
        ref={own}
        covered={covered}
        refreshControl={refreshControl}
        onScroll={onScroll}
        automaticallyAdjustsScrollIndicatorInsets={false}
        contentContainerStyle={{ flexGrow: 1, paddingTop: top, paddingBottom: bottom, paddingHorizontal: MARGIN }}
      >
        {rows.length === 0 ? empty : (
          <View style={{ height }}>
            {placed.filter(({ y, height }) => y < moved + 2 * screen && y + height > moved - screen).map((one) => <InPlace key={one.row.key} place={one} layout={layout} time={time} query={query} pick={pick} />)}
          </View>
        )}
      </KeyboardScroll>
    </Animated.View>
  );
}

/** It is drawn once, while the list scrolls past it and the pages are turned. Every turn makes the places anew, so it looks at what is in its own. */
const InPlace = memo(function InPlace({ place: { row, x, y, width, height }, layout, time, query, pick }: { place: Placed } & Pick<RecipeListProps, 'layout' | 'time' | 'query' | 'pick'>) {
  const Card = layout === 'list' ? RowCard : RecipeCard;
  return (
    <View style={{ position: 'absolute', left: x, top: y, width, height }}>
      {'heading' in row ? <Heading heading={row.heading} /> : <Card item={row.item} time={timeOf(row, time)} query={query} pick={pick} />}
    </View>
  );
}, isDeepEqual);

function timeOf(row: DishRow, chosen?: MealCategory | null): DishTime {
  const times = 'item' in row && 'recipe' in row.item ? row.item.recipe.meal_types : [];
  return chosen && times.includes(chosen) ? chosen : (times[0] ?? 'none');
}
