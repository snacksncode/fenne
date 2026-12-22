import { FlashList, type FlashListRef } from '@shopify/flash-list';
import { useAtomValue } from 'jotai';
import { useCallback, useEffect, useEffectEvent, useImperativeHandle, useRef, useState, type Ref } from 'react';
import { useTranslation } from 'react-i18next';
import { useWindowDimensions, View } from 'react-native';
import { GestureDetector } from 'react-native-gesture-handler';
import Animated, { useAnimatedStyle, type SharedValue } from 'react-native-reanimated';
import { Day } from '@/components/menu/day';
import { DishRow } from '@/components/menu/dish-row';
import { dayAt, dragAtom, useMealDrag } from '@/components/menu/drag';
import { landedAtom } from '@/components/menu/use-meal-changes';
import type { ScrollProps } from '@/components/ui/screen';
import { radius } from '@/constants/layout';
import { useRecipe } from '@/data/recipes';
import { getDaysAround } from '@/date-tools';
import { createStyles } from '@/hooks/use-styles';
import { useToday } from '@/hooks/use-today';

export type DaysRef = { show: (day: string) => void };

type Props = {
  ref: Ref<DaysRef>;
  scroll: ScrollProps;
  /** The day at the top, after scrolling, and whether today can be seen. */
  onLook: (top: string, isTodayVisible: boolean) => void;
};

/** All the days, two years back and a year ahead. Each fetches its month when it is about to be seen. */
export function Days({ ref, scroll, onLook }: Props) {
  const today = useToday();
  const [days] = useState(() => getDaysAround(today, 24, 12));
  const list = useRef<FlashListRef<string>>(null);
  const { height } = useWindowDimensions();
  const { paddingTop, paddingBottom } = scroll.contentContainerStyle;
  const { gesture, shift } = useMealDrag(list, days, paddingTop, paddingBottom);
  const drag = useAtomValue(dragAtom);

  const show = useCallback(
    (day: string) => {
      const index = days.indexOf(day);
      if (index >= 0) void list.current?.scrollToIndex({ index, viewOffset: -paddingTop, animated: true });
    },
    [days, paddingTop]
  );
  useImperativeHandle(ref, () => ({ show }), [show]);
  // Another touch of the open tab goes back to today.
  useImperativeHandle(scroll.ref, () => ({ scrollToTop: () => show(today) }), [show, today]);

  const isVisible = (day: string) => {
    if (!list.current) return false;
    const index = days.indexOf(day);
    return index >= dayAt(list.current, paddingTop) && index <= dayAt(list.current, height - paddingBottom - 40);
  };
  const landed = useAtomValue(landedAtom)?.date;
  const showLanded = useEffectEvent((day: string) => {
    if (!isVisible(day)) show(day);
  });
  useEffect(() => {
    if (landed) showLanded(landed);
  }, [landed]);

  return (
    <GestureDetector gesture={gesture}>
      <View style={{ flex: 1 }}>
        <FlashList
          {...scroll}
          ref={list}
          data={days}
          renderItem={({ item }) => <Day date={item} />}
          keyExtractor={(day) => day}
          initialScrollIndex={days.indexOf(today)}
          initialScrollIndexParams={{ viewOffset: -paddingTop }}
          onViewableItemsChanged={() => {
            if (list.current) onLook(days[dayAt(list.current, paddingTop + 20)] ?? today, isVisible(today));
          }}
          scrollEnabled={!drag}
          scrollsToTop={false}
          showsVerticalScrollIndicator={false}
        />
        {drag && <Ghost shift={shift} />}
      </View>
    </GestureDetector>
  );
}

/** The dragged meal, lifted above the days. */
function Ghost({ shift }: { shift: SharedValue<number> }) {
  const { t } = useTranslation('meals');
  const styles = useStyles();
  const drag = useAtomValue(dragAtom);
  const { data: recipe } = useRecipe(drag?.meal.recipe_id ?? 0);
  const animatedStyle = useAnimatedStyle(() => ({ transform: [{ translateY: shift.get() }] }));
  if (!drag) return null;
  return (
    <Animated.View pointerEvents="none" style={[styles.ghost, { top: drag.top }, animatedStyle]}>
      <DishRow name={drag.meal.name} detail={t(`categories.${drag.meal.category}`)} recipe={recipe} />
    </Animated.View>
  );
}

const useStyles = createStyles((colors) => ({
  ghost: {
    position: 'absolute',
    // Keeps the dish exactly where it was in its row.
    left: 66,
    right: 40,
    paddingHorizontal: 16,
    borderRadius: radius.row + 6,
    borderCurve: 'continuous',
    backgroundColor: colors.card,
    boxShadow: '0 12px 32px #00000040',
  },
}));
