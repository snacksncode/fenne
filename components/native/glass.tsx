import { GlassView } from 'expo-glass-effect';
import { createContext, use, useState } from 'react';
import { StyleSheet, View, type ViewProps } from 'react-native';
import Animated from 'react-native-reanimated';
import { covers } from '@/constants/colors';
import { useGlass } from '@/hooks/use-glass';
import { useColors } from '@/hooks/use-styles';

export type GlassProps = ViewProps & { tint?: string; /** The line around it where there is no Liquid Glass, in the darker color of the same hue. The orange buttons have theirs. */ edge?: string; /** For the orange buttons, so that the dark symbol is always readable. */ isStrong?: boolean; /** It stretches and shines under the finger, as the system's own. What is touched has to be inside it. */ isAlive?: boolean };

/** Everything in it looks as where there is no Liquid Glass. */
export const NoGlass = createContext(false);

/**
 * For what floats above the content. With `tint` the glass itself has that color. Where there is no Liquid Glass
 * (Android, older iOS), it is the same shape in the full color with the same thin line, and nothing more: no shadow and no shine.
 */
export function Glass({ style, tint, edge, isStrong, isAlive, children, ...props }: GlassProps) {
  const c = useColors();
  const isOff = use(NoGlass);
  const [isTouched, setIsTouched] = useState(false);
  const color = tint ?? c.floating;
  const line = tint ? (edge ?? (isStrong && tint === c.primary ? c.primaryOutline : undefined)) : c.cardOutline;
  const cover = covers[isStrong ? 'main' : tint ? 'colored' : 'plain'];
  if (useGlass() && !isOff)
    return (
      <GlassView
        {...props}
        glassEffectStyle="regular"
        isInteractive={isAlive}
        tintColor={`${color}${cover}`}
        style={style}
        onTouchStart={isAlive ? () => setIsTouched(true) : undefined}
        onTouchEnd={() => setIsTouched(false)}
        onTouchCancel={() => setIsTouched(false)}
      >
        {/* A color has a bright edge from the glass itself. On cream that cannot be seen. */}
        {line === c.cardOutline && <Edge around={style} isAlive={isAlive} isTouched={isTouched} />}
        {children}
      </GlassView>
    );
  return <View {...props} style={[{ backgroundColor: color, borderWidth: line ? 1 : 0, borderColor: line }, style]}>{children}</View>;
}

/** A thin line around the glass. */
function Edge({ around, isAlive, isTouched }: { around: GlassProps['style']; isAlive?: boolean; isTouched: boolean }) {
  const { glassEdge } = useColors();
  const { borderRadius, borderTopLeftRadius, borderTopRightRadius, borderBottomLeftRadius, borderBottomRightRadius } = StyleSheet.flatten(around) ?? {};
  const line = [StyleSheet.absoluteFill, { borderRadius, borderTopLeftRadius, borderTopRightRadius, borderBottomLeftRadius, borderBottomRightRadius, borderWidth: StyleSheet.hairlineWidth, borderColor: glassEdge }];
  return isAlive ? <Animated.View pointerEvents="none" style={[line, edgeOf(isTouched)]} /> : <View pointerEvents="none" style={line} />;
}

/** Glass grows under the finger and the line does not, so it waits until the glass is back in its place. */
const edgeOf = (isTouched: boolean) => ({ opacity: isTouched ? 0 : 1, transitionProperty: 'opacity' as const, transitionDuration: isTouched ? 0 : 160, transitionDelay: isTouched ? 0 : 420 });
