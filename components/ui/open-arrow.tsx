import { ChevronDown } from 'lucide-react-native';
import Animated, { useReducedMotion } from 'react-native-reanimated';
import { check, outCss } from '@/constants/motion';
import { useColors } from '@/hooks/use-styles';

/** The arrow of what opens over or under itself. It turns up while that is open. */
export function OpenArrow({ isOpen, size = 20, color, strokeWidth = 2.5 }: { isOpen?: boolean; size?: number; color?: string; strokeWidth?: number }) {
  const c = useColors();
  const isStill = useReducedMotion();
  return (
    <Animated.View style={{ transform: [{ rotate: isOpen ? '180deg' : '0deg' }], transitionProperty: 'transform', transitionDuration: isStill ? 0 : check.duration, transitionTimingFunction: outCss }}>
      <ChevronDown size={size} color={color ?? c.onSurfaceFaint} strokeWidth={strokeWidth} />
    </Animated.View>
  );
}
