import { GlassView } from 'expo-glass-effect';
import { createContext, use, useState } from 'react';
import { StyleSheet, View, type ViewProps } from 'react-native';
import Animated from 'react-native-reanimated';
import { covers } from '@/constants/colors';
import { glassEdgeGoes, glassEdgeReturns } from '@/constants/motion';
import { useGlass } from '@/hooks/use-glass';
import { useColors } from '@/hooks/use-styles';

export type GlassProps = ViewProps & { tint?: string; edge?: string; isStrong?: boolean; isAlive?: boolean };

export const NoGlass = createContext(false);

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
        {line === c.cardOutline && <Edge around={style} isAlive={isAlive} isTouched={isTouched} />}
        {children}
      </GlassView>
    );
  return <View {...props} style={[{ backgroundColor: color, borderWidth: line ? 1 : 0, borderColor: line }, style]}>{children}</View>;
}

function Edge({ around, isAlive, isTouched }: { around: GlassProps['style']; isAlive?: boolean; isTouched: boolean }) {
  const { glassEdge } = useColors();
  const { borderRadius, borderTopLeftRadius, borderTopRightRadius, borderBottomLeftRadius, borderBottomRightRadius } = StyleSheet.flatten(around) ?? {};
  const line = [StyleSheet.absoluteFill, { borderRadius, borderTopLeftRadius, borderTopRightRadius, borderBottomLeftRadius, borderBottomRightRadius, borderWidth: StyleSheet.hairlineWidth, borderColor: glassEdge }];
  return isAlive ? <Animated.View pointerEvents="none" style={[line, edgeOf(isTouched)]} /> : <View pointerEvents="none" style={line} />;
}

const edgeOf = (isTouched: boolean) => ({ opacity: isTouched ? 0 : 1, transitionProperty: 'opacity' as const, ...(isTouched ? glassEdgeGoes : glassEdgeReturns) });
