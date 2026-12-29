import { Menu } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';
import { GestureDetector, type NativeGesture, usePanGesture } from 'react-native-gesture-handler';
import Animated, { type SharedValue, useAnimatedStyle, withSpring, withTiming } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { Text } from '@/components/native/text';
import { AISLE, AisleIcon } from '@/components/ui/aisle-icon';
import { MARGIN } from '@/constants/design';
import { check, lift, spring } from '@/constants/motion';
import { useColors } from '@/hooks/use-styles';
import { haptics } from '@/lib/haptics';

const { select } = haptics;

export type Drag = {
  row: number;
  last: number;
  order: SharedValue<string[]>;
  active: SharedValue<string | null>;
  latest: SharedValue<string | null>;
  y: SharedValue<number>;
  finger: SharedValue<number | null>;
  grip: SharedValue<number>;
  offset: SharedValue<number>;
};

export function follow({ row, last, order, active, y, finger, grip }: Drag, offset: number) {
  'worklet';
  const id = active.get();
  const at = finger.get();
  if (id === null || at === null) return;
  const next = Math.min(Math.max(at + offset - grip.get(), 0), last * row);
  y.set(next);
  const to = Math.round(next / row);
  if (order.get().indexOf(id) === to) return;
  const moved = order.get().filter((other) => other !== id);
  moved.splice(to, 0, id);
  order.set(moved);
  scheduleOnRN(select);
}

type RowProps = { id: string; name: string; index: number; drag: Drag; scroll: NativeGesture; onGrab: () => void; onMove: (by: 1 | -1) => void; onDrop: (order: string[]) => void };

export function AisleRow({ id, name, index, drag, scroll, onGrab, onMove, onDrop }: RowProps) {
  const { t } = useTranslation('account');
  const c = useColors();
  const { row, last, order, active, latest, y, finger, grip, offset } = drag;

  const pan = usePanGesture({
    minDistance: 0,
    maxPointers: 1,
    block: scroll,
    onBegin: (event) => {
      'worklet';
      if (finger.get() !== null) return;
      y.set(order.get().indexOf(id) * row);
      grip.set(event.absoluteY + offset.get() - y.get());
      finger.set(event.absoluteY);
      latest.set(id);
      active.set(id);
      scheduleOnRN(onGrab);
    },
    onUpdate: (event) => {
      'worklet';
      if (active.get() !== id) return;
      finger.set(event.absoluteY);
      follow(drag, offset.get());
    },
    onFinalize: () => {
      'worklet';
      if (active.get() !== id) return;
      finger.set(null);
      active.set(null);
      scheduleOnRN(onDrop, order.get());
    },
  });

  const place = useAnimatedStyle(() => {
    const isActive = active.get() === id;
    return {
      zIndex: isActive ? 2 : latest.get() === id ? 1 : 0,
      transform: [
        { translateY: isActive ? y.get() : withSpring(order.get().indexOf(id) * row, spring) },
        { scale: withTiming(isActive ? 1.02 : 1, lift) },
      ],
    };
  });
  const card = useAnimatedStyle(() => ({ opacity: withTiming(active.get() === id ? 1 : 0, lift) }));
  const line = useAnimatedStyle(() => ({ opacity: withTiming(active.get() === id || order.get()[last] === id ? 0 : 1, check) }));

  return (
    <Animated.View style={[s.row, { height: row }, place]}>
      <Animated.View style={[s.line, { backgroundColor: c.divider }, line]} />
      <Animated.View style={[s.card, { backgroundColor: c.floating, borderColor: c.active }, card]} />
      <AisleIcon aisle={id} />
      <Text accessible={false} variant="headline" numberOfLines={2} style={{ flex: 1 }}>{name}</Text>
      <GestureDetector gesture={pan}>
        <View
          accessible
          accessibilityRole="adjustable"
          accessibilityLabel={name}
          accessibilityValue={{ text: t('place', { place: index + 1, all: last + 1 }) }}
          accessibilityActions={[{ name: 'increment', label: t('move_down') }, { name: 'decrement', label: t('move_up') }]}
          onAccessibilityAction={({ nativeEvent }) => {
            const by = nativeEvent.actionName === 'increment' ? 1 : -1;
            if (index + by >= 0 && index + by <= last) onMove(by);
          }}
          style={s.handle}
        >
          <Menu size={22} color={c.onSurfaceFaint} strokeWidth={2.2} />
        </View>
      </GestureDetector>
    </Animated.View>
  );
}

const s = StyleSheet.create({
  row: { position: 'absolute', top: 0, left: 0, right: 0, flexDirection: 'row', alignItems: 'center', gap: 14, paddingLeft: MARGIN },
  line: { position: 'absolute', left: MARGIN + AISLE + 14, right: MARGIN, bottom: 0, height: 1 },
  card: { position: 'absolute', left: 10, right: 10, top: 2, bottom: 2, borderRadius: 20, borderCurve: 'continuous', borderWidth: 1.5 },
  handle: { width: 58, height: '100%', alignItems: 'center', justifyContent: 'center' },
});
