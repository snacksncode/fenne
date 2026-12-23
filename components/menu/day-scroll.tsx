import { useHeaderHeight } from 'expo-router/react-navigation';
import { createContext, use, type ComponentProps, type ReactNode, type Ref } from 'react';
import { Platform, ScrollView, useWindowDimensions, View, type LayoutChangeEvent, type ViewStyle } from 'react-native';
import {
  clamp,
  useAnimatedRef,
  useAnimatedStyle,
  useDerivedValue,
  useScrollOffset,
  useSharedValue,
  withTiming,
  type AnimatedRef,
  type SharedValue,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BAR_GAP, BAR_HEIGHT, MEAL_PHOTO, rowHeight } from '@/constants/design';

/** The navigation bar with a small title. */
const BAR = 44;
/** Above the first day and above a date that stays, because the bar blurs what is right under it. */
export const AIR = 10;

/** How much of the list is under the bars at the top. On Android the list starts below them. */
export const useCovered = () => {
  const { top } = useSafeAreaInsets();
  return (Platform.OS === 'ios' ? top + BAR : 0) + AIR;
};

type Scroll = { list: AnimatedRef<ScrollView>; offset: SharedValue<number> };
const ScrollContext = createContext<Scroll | null>(null);
/** In its cell. */
export type DayPlace = { y: number; height: number };
const TopContext = createContext(0);

/** Around the list of days, so that dates can stay on the screen for as long as their day does. */
export function DayScroll({ children }: { children: ReactNode }) {
  const list = useAnimatedRef<ScrollView>();
  // Where the list stands before it is scrolled for the first time.
  const offset = useSharedValue(AIR - useCovered());
  useScrollOffset(list, offset);
  return <ScrollContext value={{ list, offset }}>{children}</ScrollContext>;
}

/** The `renderScrollComponent` of the list. */
export function DayScroller({ ref, ...props }: ComponentProps<typeof ScrollView>) {
  const { list } = use(ScrollContext)!;
  return (
    <ScrollView
      {...props}
      ref={(view) => {
        if (view) list(view);
        if (typeof ref === 'function') ref(view);
        else if (ref) ref.current = view;
      }}
    />
  );
}

/** The `CellRendererComponent` of the list, which is told where in the list it stands. */
export function DayCell({ style, ref, ...props }: ComponentProps<typeof View> & { style: ViewStyle; ref?: Ref<View> }) {
  return (
    <TopContext value={Number(style.top)}>
      <View {...props} ref={ref} style={style} />
    </TopContext>
  );
}

/** For a date in a `DayCell`: it goes down with the top of the screen until the end of its day pushes it out. */
export function useStickyDate() {
  const { offset } = use(ScrollContext)!;
  const covered = useCovered();
  const top = use(TopContext);
  const day = useSharedValue<DayPlace>({ y: 0, height: 0 });
  const height = useSharedValue(0);
  const style = useAnimatedStyle(() => ({
    transform: [
      {
        translateY: clamp(offset.get() + covered - top - day.get().y, 0, Math.max(day.get().height - height.get(), 0)),
      },
    ],
  }));
  return {
    style,
    day,
    onDayLayout: ({ nativeEvent: { layout } }: LayoutChangeEvent) => day.set({ y: layout.y, height: layout.height }),
    onDateLayout: ({ nativeEvent: { layout } }: LayoutChangeEvent) => height.set(layout.height),
  };
}

/** For the photo of a meal in a `DayCell`: it goes out before it would come under the plus, which is in its column. */
export function useAbovePlus(day: SharedValue<DayPlace>) {
  const { offset } = use(ScrollContext)!;
  const { height } = useWindowDimensions();
  const { bottom } = useSafeAreaInsets();
  const header = useHeaderHeight();
  const top = use(TopContext);
  const row = useSharedValue(0);
  const plus = height - (Platform.OS === 'ios' ? 0 : header) - bottom - BAR_GAP - BAR_HEIGHT;
  const isUnder = useDerivedValue(() => top + day.get().y + row.get() + PHOTO_BOTTOM - offset.get() > plus - BAR_GAP);
  return {
    // At once or not at all, so that it never stays half transparent.
    style: useAnimatedStyle(() => ({ opacity: withTiming(isUnder.get() ? 0 : 1, { duration: 180 }) })),
    onRowLayout: ({ nativeEvent: { layout } }: LayoutChangeEvent) => row.set(layout.y),
  };
}

/** In its row. */
const PHOTO_BOTTOM = (rowHeight.meal + MEAL_PHOTO.height) / 2;
