import Animated, { interpolateColor, useAnimatedStyle } from 'react-native-reanimated';
import { Row } from '@/components/native/row';
import { useCheckProgress } from '@/hooks/use-check-progress';
import { createStyles, useColors } from '@/hooks/use-styles';

type Props = { name: string; value: boolean; onChange: (value: boolean) => void };

/** A setting that is on or off. */
export function SwitchRow({ name, value, onChange }: Props) {
  return (
    <Row
      name={name}
      role="switch"
      isChecked={value}
      trailing={<Switch isOn={value} />}
      onPress={() => onChange(!value)}
    />
  );
}

/** Only a picture, like `Check`. */
function Switch({ isOn }: { isOn: boolean }) {
  const styles = useStyles();
  const colors = useColors();
  const progress = useCheckProgress(isOn);
  const track = useAnimatedStyle(() => ({
    backgroundColor: interpolateColor(progress.get(), [0, 1], [colors.track, colors.labelMuted]),
  }));
  const knob = useAnimatedStyle(() => ({
    backgroundColor: interpolateColor(progress.get(), [0, 1], [colors.knob, colors.page]),
    transform: [{ translateX: progress.get() * TRAVEL }],
  }));
  return (
    <Animated.View style={[styles.track, track]}>
      <Animated.View style={[styles.knob, knob]} />
    </Animated.View>
  );
}

const WIDTH = 50;
const HEIGHT = 30;
const GAP = 3;
const TRAVEL = WIDTH - HEIGHT;
const useStyles = createStyles((colors) => ({
  track: { width: WIDTH, height: HEIGHT, padding: GAP, borderRadius: HEIGHT / 2 },
  knob: {
    width: HEIGHT - 2 * GAP,
    height: HEIGHT - 2 * GAP,
    borderRadius: HEIGHT / 2,
    boxShadow: '0 1px 3px #00000026',
  },
}));
