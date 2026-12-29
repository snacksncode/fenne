import { Star } from 'lucide-react-native';
import { type ComponentProps, type ReactElement, memo, type Ref, startTransition, useEffect, useImperativeHandle, useLayoutEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { type ScrollViewInstance, useWindowDimensions, View } from 'react-native';
import type { ScrollHandlerProcessed, SharedValue } from 'react-native-reanimated';
import { isDeepEqual } from 'remeda';
import { MOST } from '@/components/native/text';
import { inColumns, inRows, type Placed } from '@/components/recipes/columns';
import { RecipeCard, type RecipeCardProps } from '@/components/recipes/recipe-card';
import { RowCard } from '@/components/recipes/row-card';
import { type DishGroup, type DishRow, rowsOf } from '@/components/recipes/recipe-groups';
import type { DishTime } from '@/components/ui/dish-paper';
import { GroupTitle } from '@/components/ui/group-title';
import { mealIcons } from '@/components/ui/meal-icons';
import { KeyboardScroll } from '@/components/ui/keyboard-scroll';
import { useMoved } from '@/hooks/use-moved';
import { MARGIN } from '@/constants/design';
import type { MealCategory } from '@/data/recipes';
import { useColors, useMealColors } from '@/hooks/use-styles';
import type { RecipeLayout } from '@/lib/recipe-layout';

const OVER_KEYBOARD = 0.5;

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
  choice: string;
  time?: MealCategory | null;
  query: string;
  scrolled: SharedValue<number>;
  onScroll: ScrollHandlerProcessed;
  top: number;
  bottom: number;
  covered: number;
  onPick?: RecipeCardProps['onPick'];
  refreshControl?: ComponentProps<typeof KeyboardScroll>['refreshControl'];
  empty?: ReactElement;
  after?: ReactElement;
};

export function RecipeList({ ref, layout, groups, choice, time, query, scrolled, onScroll, top, bottom, covered, onPick, refreshControl, empty, after }: RecipeListProps) {
  const own = useRef<ScrollViewInstance>(null);
  const isFirst = useRef(true);
  const { width, height: screen, fontScale } = useWindowDimensions();
  const rows = rowsOf(groups);
  const { placed, height } = (layout === 'list' ? inRows : inColumns)(rows, width - 2 * MARGIN, Math.min(fontScale, MOST.cardDish));
  const moved = useMoved(scrolled, choice);
  useImperativeHandle(ref, () => ({ toTop: (animated) => own.current?.scrollTo({ y: 0, animated }) }));
  useLayoutEffect(() => {
    if (!isFirst.current) own.current?.scrollTo({ y: 0, animated: false });
    isFirst.current = false;
  }, [choice]);
  const near = placed.filter(({ y, height }) => y < moved + 2 * screen && y + height > moved - screen);
  const [drawn, setDrawn] = useState<{ choice: string; keys: string[] }>();
  const isAll = drawn?.choice === choice;
  const seen = moved + (drawn ? OVER_KEYBOARD : 1) * screen;
  const shown = isAll ? near : near.filter(({ row, y }) => y < seen || drawn?.keys.includes(row.key));
  useEffect(() => {
    if (isAll) return;
    const frame = requestAnimationFrame(() => startTransition(() => setDrawn({ choice, keys: near.map(({ row }) => row.key) })));
    return () => cancelAnimationFrame(frame);
  }, [isAll, choice, near]);
  return (
    <View style={{ flex: 1 }}>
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
            {shown.map((one) => <InPlace key={one.row.key} place={one} layout={layout} time={time} query={query} onPick={onPick} />)}
          </View>
        )}
        {after}
      </KeyboardScroll>
    </View>
  );
}

const InPlace = memo(function InPlace({ place: { row, x, y, width, height }, layout, time, query, onPick }: { place: Placed } & Pick<RecipeListProps, 'layout' | 'time' | 'query' | 'onPick'>) {
  const Card = layout === 'list' ? RowCard : RecipeCard;
  return (
    <View style={{ position: 'absolute', left: x, top: y, width, height }}>
      {'heading' in row ? <Heading heading={row.heading} /> : <Card item={row.item} time={timeOf(row, time)} query={query} onPick={onPick} />}
    </View>
  );
}, isDeepEqual);

function timeOf(row: DishRow, chosen?: MealCategory | null): DishTime {
  const times = 'item' in row ? row.item.recipe.meal_types : [];
  return chosen && times.includes(chosen) ? chosen : (times[0] ?? 'none');
}
