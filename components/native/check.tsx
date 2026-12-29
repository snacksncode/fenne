import Animated, { useAnimatedProps, useAnimatedStyle, type SharedValue } from 'react-native-reanimated';
import Svg, { Circle, Path } from 'react-native-svg';
import { MARK } from '@/constants/design';
import { useCheckProgress } from '@/hooks/use-check-progress';
import { useColors } from '@/hooks/use-styles';

const AnimatedCircle = Animated.createAnimatedComponent(Circle);
const AnimatedPath = Animated.createAnimatedComponent(Path);

export const TICK = 'm9 14.4 3.4 3.4 6.6-7';
export const TICK_LENGTH = 18;

export function Check({ isChecked }: { isChecked: boolean }) {
  return <Drawing progress={useCheckProgress(isChecked)} />;
}

function Drawing({ progress }: { progress: SharedValue<number> }) {
  const colors = useColors();
  const disc = useAnimatedProps(() => ({ r: 12 * Math.min(progress.get() * 2, 1) }));
  const tick = useAnimatedProps(() => {
    const drawn = Math.max(progress.get() - 0.3, 0) / 0.7;
    return { strokeDashoffset: TICK_LENGTH * (1 - drawn), opacity: drawn > 0.05 ? 1 : 0 };
  });
  const swell = useAnimatedStyle(() => ({ transform: [{ scale: 1 + 0.14 * Math.sin(Math.PI * progress.get()) }] }));
  return (
    <Animated.View style={swell}>
      <Svg width={MARK} height={MARK} viewBox="0 0 28 28">
        <Circle cx={14} cy={14} r={11} fill="none" stroke={colors.onSurfaceFaint} strokeWidth={1.8} />
        <AnimatedCircle cx={14} cy={14} fill={colors.pill} animatedProps={disc} />
        <AnimatedPath
          d={TICK}
          fill="none"
          stroke={colors.onPill}
          strokeWidth={2.6}
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeDasharray={TICK_LENGTH}
          animatedProps={tick}
        />
      </Svg>
    </Animated.View>
  );
}
