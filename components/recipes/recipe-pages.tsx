import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { type SharedValue, useAnimatedScrollHandler, useSharedValue } from 'react-native-reanimated';
import type { RecipeTime } from '@/components/recipes/filters';
import type { RecipeListProps } from '@/components/recipes/recipe-list';
import type { TimePages } from '@/components/recipes/use-time-pages';
import { useIdleTurn, useWhenIdle } from '@/hooks/use-idle-turn';
import type { RecipeLayout } from '@/lib/recipe-layout';

type PageProps = Pick<RecipeListProps, 'layout' | 'scrolled' | 'onScroll' | 'top'>;
type Props = {
  layout: RecipeLayout;
  times: RecipeTime[];
  chosen: number;
  pages: TimePages;
  /** Over the first card. */
  top: number;
  children: (time: RecipeTime, page: PageProps, isInView: boolean) => ReactNode;
};

/** The recipes of every time on a page of their own, side by side. Their names are in a `TimeBar` with the same `pages`, above the search field. */
export function RecipePages({ layout, times, chosen, pages, top, children }: Props) {
  const { pager, onScroll, width, start } = pages;
  return (
    <Animated.ScrollView
      ref={pager}
      horizontal
      pagingEnabled
      directionalLockEnabled
      showsHorizontalScrollIndicator={false}
      keyboardShouldPersistTaps="handled"
      scrollsToTop={false}
      contentOffset={{ x: start, y: 0 }}
      onScroll={onScroll}
      style={StyleSheet.absoluteFill}
    >
      {times.map((time, index) => (
        <View key={time.value} accessibilityElementsHidden={index !== chosen} importantForAccessibility={index === chosen ? 'auto' : 'no-hide-descendants'} style={{ width }}>
          <OnePage index={index} isInView={index === chosen} downs={pages.downs} layout={layout} top={top}>{(page) => children(time, page, index === chosen)}</OnePage>
        </View>
      ))}
    </Animated.ScrollView>
  );
}

type OnePageProps = Pick<PageProps, 'layout' | 'top'> & { index: number; isInView: boolean; downs: SharedValue<number[]>; children: (page: PageProps) => ReactNode };

function OnePage({ index, isInView, downs, layout, top, children }: OnePageProps) {
  const isDrawn = useIdleTurn(isInView, 0);
  const scrolled = useSharedValue(0);
  const onScroll = useAnimatedScrollHandler((event) => {
    scrolled.set(event.contentOffset.y);
    downs.modify((all) => {
      'worklet';
      all[index] = event.contentOffset.y;
      return all;
    });
  });
  // What somebody writes is first of all for the page they see. The others follow when the phone has nothing else to do.
  const draw = useWhenIdle(children, isInView);
  return isDrawn && draw({ layout, scrolled, onScroll, top });
}
