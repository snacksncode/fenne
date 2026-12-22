import { useEffect } from 'react';
import Animated, { useAnimatedProps, useSharedValue, withSpring, withTiming } from 'react-native-reanimated';
import Svg, { Circle, Path } from 'react-native-svg';
import { ease, spring } from '@/constants/motion';
import { useColors } from '@/hooks/use-styles';

const AnimatedCircle = Animated.createAnimatedComponent(Circle);
const AnimatedPath = Animated.createAnimatedComponent(Path);

const TICK_LENGTH = 22;

export type CheckCircleProps = { isChecked: boolean };

/** Only a picture. `ListRow` makes it a checkbox. */
export function CheckCircle({ isChecked }: CheckCircleProps) {
  const colors = useColors();
  const progress = useSharedValue(isChecked ? 1 : 0);
  const tick = useSharedValue(isChecked ? 1 : 0);
  useEffect(() => {
    progress.set(withSpring(isChecked ? 1 : 0, spring));
    tick.set(withTiming(isChecked ? 1 : 0, ease));
  }, [isChecked, progress, tick]);

  const discProps = useAnimatedProps(() => ({ r: 14.2 * Math.max(progress.get(), 0) }));
  const tickProps = useAnimatedProps(() => ({
    strokeDashoffset: TICK_LENGTH * (1 - tick.get()),
    // A round line cap would leave a dot.
    opacity: tick.get() > 0.05 ? 1 : 0,
  }));

  return (
    <Svg width={34} height={34}>
      <Circle cx={17} cy={17} r={13} fill="none" stroke={isChecked ? colors.primary : colors.outline} strokeWidth={2.4} />
      <AnimatedCircle cx={17} cy={17} fill={colors.primary} animatedProps={discProps} />
      <AnimatedPath
        d="m11 17.4 4.2 4.2 8-8.6"
        fill="none"
        stroke={colors.onPrimary}
        strokeWidth={3.6}
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeDasharray={TICK_LENGTH}
        animatedProps={tickProps}
      />
    </Svg>
  );
}
