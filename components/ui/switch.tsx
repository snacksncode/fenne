import { StyleSheet } from 'react-native';
import Animated, { interpolateColor, useAnimatedStyle } from 'react-native-reanimated';
import { useCheckProgress } from '@/hooks/use-check-progress';
import { useColors } from '@/hooks/use-styles';

/** Long, with a wide knob, like the one in the system. */
const TRACK = 66;
const KNOB = 39;
const INSET = 3;

/** At the end of a row that changes it. `onChange` is for the one of iOS, which is also touched by itself. */
export type SwitchProps = { isOn: boolean; onChange: (isOn: boolean) => void };

export function Switch({ isOn }: SwitchProps) {
  const c = useColors();
  const progress = useCheckProgress(isOn);
  const track = useAnimatedStyle(() => ({
    backgroundColor: interpolateColor(progress.get(), [0, 1], [c.switchOff, c.primary]),
    borderColor: interpolateColor(progress.get(), [0, 1], [c.switchOffOutline, c.primaryOutline]),
  }));
  const knob = useAnimatedStyle(() => ({ transform: [{ translateX: progress.get() * (TRACK - KNOB - 2 * INSET) }] }));
  return <Animated.View style={[s.track, track]}><Animated.View style={[s.knob, { backgroundColor: c.knob }, knob]} /></Animated.View>;
}

const s = StyleSheet.create({
  track: { width: TRACK, height: 30, borderRadius: 15, borderWidth: 1, padding: INSET - 1 },
  knob: { width: KNOB, height: 24, borderRadius: 12 },
});
