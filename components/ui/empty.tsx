import type { LucideIcon } from 'lucide-react-native';
import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { useReanimatedKeyboardAnimation } from 'react-native-keyboard-controller';
import Animated, { useAnimatedStyle } from 'react-native-reanimated';
import { MovingView } from '@/components/native/moving-view';
import { Text } from '@/components/native/text';
import { appear } from '@/constants/motion';
import { useColors } from '@/hooks/use-styles';

type Props = {
  Icon: LucideIcon;
  text: string;
  isNew?: boolean;
  fieldBottom?: number;
  children?: ReactNode;
};

export function Empty({ Icon, text, isNew, fieldBottom, children }: Props) {
  const c = useColors();
  const { height, progress } = useReanimatedKeyboardAnimation();
  const lift = useAnimatedStyle(() => ({
    transform: [{ translateY: fieldBottom === undefined ? 0 : Math.min(0, height.get() + progress.get() * fieldBottom) / 2 }],
  }));
  return (
    <Animated.View accessibilityLiveRegion="polite" style={[s.place, lift]}>
      <MovingView entering={appear} style={[s.tile, { backgroundColor: isNew ? c.pill : c.tile }]}>
        <Icon size={44} color={isNew ? c.onPill : c.onTile} strokeWidth={2} />
      </MovingView>
      <MovingView entering={appear}><Text variant="title2" style={{ textAlign: 'center' }}>{text}</Text></MovingView>
      {children && <View style={s.buttons}>{children}</View>}
    </Animated.View>
  );
}

const s = StyleSheet.create({
  place: { alignItems: 'center', flexGrow: 1, justifyContent: 'center', gap: 20, paddingVertical: 24 },
  tile: { width: 88, height: 88, borderRadius: 28, borderCurve: 'continuous', alignItems: 'center', justifyContent: 'center' },
  buttons: { minWidth: 240, maxWidth: '100%', gap: 10, marginTop: 4 },
});
