import { type LayoutChangeEvent, Pressable, StyleSheet } from 'react-native';
import Animated, { interpolate, interpolateColor, scrollTo, type SharedValue, useAnimatedReaction, useAnimatedRef, useAnimatedStyle, useDerivedValue, useSharedValue } from 'react-native-reanimated';
import { Text } from '@/components/native/text';
import type { RecipeTime } from '@/components/recipes/filters';
import { MARGIN, TIMES_HEIGHT } from '@/constants/design';
import { haptics } from '@/lib/haptics';


type Props = { times: RecipeTime[]; /** The one in view. Between two of them it is a part. */ at: SharedValue<number>; chosen: number; onChoose: (page: number) => void };

/** The names scroll by themselves, so that the one in view is always in the middle, as far as it goes. */
function useNames({ at, times }: Pick<Props, 'at' | 'times'>) {
  const names = useAnimatedRef<Animated.ScrollView>();
  const zeros = times.map(() => 0);
  const range = times.map((_, index) => index);
  const xs = useSharedValue(zeros);
  const widths = useSharedValue(zeros);
  const seen = useSharedValue(0);
  const place = useDerivedValue(() => ({ x: interpolate(at.get(), range, xs.get(), 'clamp'), width: interpolate(at.get(), range, widths.get(), 'clamp') }));
  useAnimatedReaction(
    () => {
      const { x, width } = place.get();
      const end = xs.get().at(-1)! + widths.get().at(-1)! + SIDE;
      const isMeasured = seen.get() > 0 && Math.min(...widths.get()) > 0;
      return isMeasured ? Math.min(Math.max(0, x + width / 2 - seen.get() / 2), Math.max(0, end - seen.get())) : null;
    },
    (to, before) => {
      if (to !== null && to !== before) scrollTo(names, to, 0, false);
    }
  );
  const onPlace = (index: number) => ({ nativeEvent: { layout: { x, width } } }: LayoutChangeEvent) => {
    // All of them are measured at once, and each has to see what the others have written.
    xs.modify((all) => {
      'worklet';
      all[index] = x;
      return all;
    });
    widths.modify((all) => {
      'worklet';
      all[index] = width;
      return all;
    });
  };
  return { names, range, place, onPlace, onSeen: ({ nativeEvent: { layout } }: LayoutChangeEvent) => seen.set(layout.width) };
}
/** Before the first name and after the last one. */
const SIDE = MARGIN;
/** Between the names and the buttons over them. */
const OVER = 6;

const touched = ({ chosen, onChoose }: Props, page: number) => () => {
  if (page === chosen) return;
  haptics.select();
  onChoose(page);
};

/** The names of the times, for the bar at the top. What lies under the one in view goes to the next one together with the page. */
export function TimeBar(props: Props) {
  const { times, at, chosen } = props;
  const { names, range, place, onPlace, onSeen } = useNames(props);
  const fills = times.map(({ fill }) => fill);
  const bubble = useAnimatedStyle(() => {
    const { x, width } = place.get();
    return { width, transform: [{ translateX: x }], backgroundColor: interpolateColor(at.get(), range, fills) };
  });
  return (
    <Animated.ScrollView ref={names} accessibilityRole="tablist" horizontal showsHorizontalScrollIndicator={false} keyboardShouldPersistTaps="handled" onLayout={onSeen} style={s.bar} contentContainerStyle={{ paddingHorizontal: SIDE }}>
      <Animated.View pointerEvents="none" style={[s.bubble, bubble]} />
      {times.map((time, index) => (
        <Pressable key={time.name} accessibilityRole="tab" accessibilityState={{ selected: index === chosen }} onLayout={onPlace(index)} onPress={touched(props, index)} style={s.name}>
          <time.Icon size={18} color={time.color} strokeWidth={2.3} />
          <Text variant="section" maxFontSizeMultiplier={1.3}>{time.name}</Text>
        </Pressable>
      ))}
    </Animated.ScrollView>
  );
}

const s = StyleSheet.create({
  bar: { height: TIMES_HEIGHT, flexGrow: 0 },
  bubble: { position: 'absolute', left: 0, top: OVER + 4, bottom: 4, borderRadius: TIMES_HEIGHT / 2 },
  name: { height: '100%', flexDirection: 'row', alignItems: 'center', gap: 6, paddingTop: OVER, paddingHorizontal: 14 },
});
