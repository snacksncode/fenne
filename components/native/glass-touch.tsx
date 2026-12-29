import { type ReactNode, useRef, useState } from 'react';
import { Pressable, type PressableProps, type StyleProp, type ViewStyle } from 'react-native';
import Animated, { useReducedMotion } from 'react-native-reanimated';
import { Glass, type GlassProps } from '@/components/native/glass';
import { Touch } from '@/components/native/touch';
import { glassGives, PRESS_SLIP } from '@/constants/motion';
import { useGlass } from '@/hooks/use-glass';

type Props = Omit<PressableProps, 'style' | 'children' | 'onPressIn' | 'onPressOut'> & Pick<GlassProps, 'tint' | 'edge' | 'isStrong'> & {
  style?: StyleProp<ViewStyle>;
  containerStyle?: StyleProp<ViewStyle>;
  children: ReactNode;
};

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);
const GROWS = 8;
const KEEPS = 4;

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
      style={[containerStyle, glassGives, { transform: [{ scale }] }]}
    >
      {glass}
    </AnimatedPressable>
  );
}
