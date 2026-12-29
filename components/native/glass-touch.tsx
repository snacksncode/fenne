import { type ReactNode, useRef, useState } from 'react';
import { Pressable, type PressableProps, type StyleProp, type ViewStyle } from 'react-native';
import Animated, { useReducedMotion } from 'react-native-reanimated';
import { Glass, type GlassProps } from '@/components/native/glass';
import { Touch } from '@/components/native/touch';
import { PRESS_SLIP } from '@/constants/motion';
import { useGlass } from '@/hooks/use-glass';

type Props = Omit<PressableProps, 'style' | 'children' | 'onPressIn' | 'onPressOut'> & Pick<GlassProps, 'tint' | 'edge' | 'isStrong'> & {
  /** Of the glass. */
  style?: StyleProp<ViewStyle>;
  /** Of what takes its place among others. */
  containerStyle?: StyleProp<ViewStyle>;
  children: ReactNode;
};

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);
/** Liquid Glass gets about this much wider on each side, whatever its size, and there is no way to set it. */
const GROWS = 8;
/** That is too much for a small pill, so the whole button gets a bit smaller at the same time and this is what is left. */
const KEEPS = 4;
const giving = { transitionProperty: 'transform', transitionDuration: 220, transitionTimingFunction: 'ease-out' } as const;

/** A button of glass. Liquid Glass stretches after the finger by itself. Anywhere else it gives way as a `Touch`. */
export function GlassTouch({ tint, edge, isStrong, style, containerStyle, children, ...props }: Props) {
  const isGlass = useGlass();
  const width = useRef(0);
  const [scale, setScale] = useState(1);
  const isStill = useReducedMotion();
  const glass = (
    <Glass tint={tint} edge={edge} isStrong={isStrong} isAlive={!props.disabled} onLayout={isGlass ? (event) => { width.current = event.nativeEvent.layout.width; } : undefined} style={style}>
      {children}
    </Glass>
  );
  if (!isGlass) return <Touch {...props} containerStyle={containerStyle}>{glass}</Touch>;
  return (
    <AnimatedPressable
      accessibilityRole="button"
      pressRetentionOffset={PRESS_SLIP}
      {...props}
      onPressIn={() => !isStill && setScale((width.current + 2 * KEEPS) / (width.current + 2 * GROWS))}
      onPressOut={() => setScale(1)}
      style={[containerStyle, giving, { transform: [{ scale }] }]}
    >
      {glass}
    </AnimatedPressable>
  );
}
