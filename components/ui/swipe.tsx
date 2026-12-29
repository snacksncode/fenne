import { Check, type LucideIcon } from 'lucide-react-native';
import { type ReactNode, useEffect, useRef, useState } from 'react';
import { Pressable, type PressableProps, StyleSheet, View } from 'react-native';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import Animated, { interpolate, type SharedValue, useAnimatedStyle, useSharedValue, withSpring, withTiming } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { GlassTouch } from '@/components/native/glass-touch';
import { MARGIN } from '@/constants/design';
import { out, thrown } from '@/constants/motion';
import { useColors } from '@/hooks/use-styles';
import { haptics } from '@/lib/haptics';

export type SwipeAction = {
  name: string;
  Icon: LucideIcon;
  /** Red for what removes, orange for what adds, brown for the rest. */
  kind: 'remove' | 'add' | 'other';
  /** The row goes away with it, so it slides out. Otherwise nothing else would show that something was added, so its button has a tick before the row comes back. */
  isLeaving?: boolean;
  onPress: () => void;
};

const SIZE = 44;
const GAP = 8;
/** From the last button to the end of the row. */
const EDGE = 10;
/** How far behind the open buttons the finger has to go for the first one to run by itself. */
const FURTHER = 64;
const LEAVE = { duration: 200, easing: out };

const widthOf = (count: number) => {
  'worklet';
  return count === 0 ? 0 : EDGE + count * (SIZE + GAP);
};
const clamp = (value: number) => {
  'worklet';
  return Math.min(Math.max(value, 0), 1);
};

/** Only one row is open at a time. */
type Opened = { close: () => void };
let opened: Opened | undefined;
const take = (row: Opened) => {
  if (opened !== row) opened?.close();
  opened = row;
};
const forget = (row: Opened) => {
  if (opened === row) opened = undefined;
};
/** For `onTouchStart` of a list with such rows. */
export const closeSwiped = () => opened?.close();

/** For the button of the row: a screen reader finds the same actions there. */
export const swipeActionsOf = (actions: SwipeAction[]): Pick<PressableProps, 'accessibilityActions' | 'onAccessibilityAction'> => ({
  accessibilityActions: actions.map(({ name }) => ({ name, label: name })),
  onAccessibilityAction: ({ nativeEvent }) => actions.find(({ name }) => name === nativeEvent.actionName)?.onPress(),
});

type Props = {
  /** After a swipe to the left. The first one is at the edge, and a long swipe runs it. */
  right?: SwipeAction[];
  /** After a swipe to the right, in the same order. */
  left?: SwipeAction[];
  /** The row goes to both edges of the screen, as `LineRow` does. */
  isWide?: boolean;
  /** The line above the row. It goes away under the finger. */
  hasLine?: boolean;
  children: ReactNode;
};

const none: SwipeAction[] = [];

/** A row that slides away from round buttons, as in the system. Always only a shortcut: the same things are in what the row opens. */
export function Swipe({ right = none, left = none, isWide, hasLine, children }: Props) {
  const c = useColors();
  const x = useSharedValue(0);
  const from = useSharedValue(0);
  const width = useSharedValue(0);
  const isArmed = useSharedValue(false);
  /** Goes to 1 when the first button is ready to run by itself. */
  const armed = useSharedValue(0);
  const [isActive, setIsActive] = useState(false);
  const [isOpen, setIsOpen] = useState(false);
  const [done, setDone] = useState<string>();
  const self = useRef<Opened>({ close: () => {} });
  const counts = [left.length, right.length] as const;

  const rest = () => {
    setIsActive(false);
    setDone(undefined);
  };
  const close = () => {
    forget(self.current);
    setIsOpen(false);
    isArmed.set(false);
    armed.set(withTiming(0, { duration: 160 }));
    x.set(withSpring(0, thrown, (isDone) => {
      if (isDone) scheduleOnRN(rest);
    }));
  };
  const start = () => {
    self.current.close = close;
    take(self.current);
    setIsActive(true);
  };
  useEffect(() => () => forget(self.current), []);

  const run = (action: SwipeAction, side: number) => {
    if (!action.isLeaving) {
      action.onPress();
      if (action.kind !== 'add') return close();
      setDone(action.name);
      setTimeout(close, 450);
      return;
    }
    isArmed.set(true);
    armed.set(withTiming(1, LEAVE));
    x.set(withTiming(side * width.get(), LEAVE, (isDone) => {
      if (isDone) scheduleOnRN(leave, action);
    }));
  };
  const leave = (action: SwipeAction) => {
    action.onPress();
    // The row stays when the change is refused.
    setTimeout(close, 600);
  };
  const runFirst = (side: number) => run((side < 0 ? right : left)[0]!, side);

  const pan = usePanGesture({
    activeOffsetX: [-12, 12],
    failOffsetY: [-10, 10],
    onActivate: (event) => {
      'worklet';
      from.set(x.get() - event.translationX);
      scheduleOnRN(start);
    },
    onUpdate: (event) => {
      'worklet';
      const next = from.get() + event.translationX;
      const count = counts[next > 0 ? 0 : 1];
      // Nothing on this side: it gives way a little and that is all.
      if (count === 0) return x.set(next * 0.12);
      x.set(next);
      const isFar = Math.abs(next) > Math.max(widthOf(count) + FURTHER, width.get() * 0.5);
      if (isFar === isArmed.get()) return;
      isArmed.set(isFar);
      armed.set(withSpring(isFar ? 1 : 0, { duration: 260, dampingRatio: 0.8 }));
      scheduleOnRN(haptics.arm);
    },
    onDeactivate: (event) => {
      'worklet';
      const at = x.get();
      const side = Math.sign(at);
      if (!event.canceled && isArmed.get()) return scheduleOnRN(runFirst, side);
      const full = widthOf(counts[side > 0 ? 0 : 1]);
      const goal = (at + event.velocityX * 0.12) * side;
      if (event.canceled || full === 0 || goal < full / 2) return scheduleOnRN(close);
      x.set(withSpring(side * full, { ...thrown, velocity: event.velocityX }));
      scheduleOnRN(setIsOpen, true);
    },
  });

  const slide = useAnimatedStyle(() => ({ transform: [{ translateX: x.get() }] }));
  const fill = useAnimatedStyle(() => ({ opacity: clamp(Math.abs(x.get()) / 28) }));
  const line = useAnimatedStyle(() => ({ opacity: 1 - clamp(Math.abs(x.get()) / 28) }));
  return (
    <View
      onLayout={(event) => width.set(event.nativeEvent.layout.width)}
      // Otherwise the list would close it under the finger.
      onTouchStart={isActive ? (event) => event.stopPropagation() : undefined}
      style={[s.place, isWide && s.wide]}
    >
      {hasLine && <Animated.View pointerEvents="none" style={[s.line, isWide && s.lineWide, { backgroundColor: c.divider }, line]} />}
      {isActive && left.map((action, index) => <ActionButton key={action.name} action={action} isDone={done === action.name} index={index} count={left.length} side={1} x={x} armed={armed} onPress={() => run(action, 1)} />)}
      {isActive && right.map((action, index) => <ActionButton key={action.name} action={action} isDone={done === action.name} index={index} count={right.length} side={-1} x={x} armed={armed} onPress={() => run(action, -1)} />)}
      <GestureDetector gesture={pan}>
        <Animated.View style={slide}>
          <Animated.View pointerEvents="none" style={[s.fill, { backgroundColor: c.pressed }, fill]} />
          <View style={isWide && s.inside}>{children}</View>
          {isOpen && <Pressable accessible={false} onPress={close} style={StyleSheet.absoluteFill} />}
        </Animated.View>
      </GestureDetector>
    </View>
  );
}

type ButtonProps = { action: SwipeAction; isDone: boolean; index: number; count: number; /** 1 on the left, -1 on the right. */ side: number; x: SharedValue<number>; armed: SharedValue<number>; onPress: () => void };

/** Grows in its place when the row makes room for it. The first one then takes all the room there is. */
function ActionButton({ action: { name, Icon, kind }, isDone, index, count, side, x, armed, onPress }: ButtonProps) {
  const c = useColors();
  const [back, line, front] = {
    remove: [c.dangerAction, c.dangerAction, c.onAction],
    add: [c.primary, c.primaryOutline, c.onPrimary],
    other: [c.neutralAction, c.neutralAction, c.onAction],
  }[kind] as [string, string, string];
  const isFirst = index === 0;
  const Sign = isDone ? Check : Icon;
  const edge = side < 0 ? 'right' : 'left';

  const place = useAnimatedStyle(() => {
    const room = Math.max(0, x.get() * side);
    const more = Math.max(0, room - widthOf(count));
    const start = EDGE + index * (SIZE + GAP);
    const grown = clamp((room - GAP - start - 8) / (SIZE - 8));
    const ready = armed.get();
    const whole = Math.max(SIZE, room - EDGE - GAP);
    return {
      [edge]: isFirst ? EDGE : start + more,
      width: isFirst ? interpolate(ready, [0, 1], [SIZE + more, whole]) : SIZE,
      opacity: isFirst ? clamp(grown * 1.6) : clamp(grown * 1.6) * (1 - 0.45 * clamp(more / FURTHER)) * clamp(1 - ready),
      transform: [{ scale: isFirst ? grown : grown * (1 - 0.4 * clamp(ready)) }],
    };
  });
  const symbol = useAnimatedStyle(() => ({ transform: [{ scale: 1 + 0.18 * armed.get() * Number(isFirst) }] }));
  return (
    <Animated.View style={[s.button, place]}>
      <GlassTouch
        isStrong
        accessibilityLabel={name}
        onPress={() => {
          haptics.tap();
          onPress();
        }}
        tint={back}
        edge={line}
        style={s.circle}
      >
        <Animated.View style={symbol}><Sign size={21} color={front} strokeWidth={isDone ? 2.8 : 2.2} /></Animated.View>
      </GlassTouch>
    </Animated.View>
  );
}

const s = StyleSheet.create({
  place: { overflow: 'hidden' },
  wide: { marginHorizontal: -MARGIN },
  inside: { paddingHorizontal: MARGIN },
  line: { position: 'absolute', top: 0, left: 0, right: 0, height: 1 },
  lineWide: { left: MARGIN, right: MARGIN },
  fill: { position: 'absolute', top: 0, bottom: 0, left: 0, right: 0, borderRadius: 22, borderCurve: 'continuous' },
  button: { position: 'absolute', top: 0, bottom: 0, justifyContent: 'center' },
  circle: { height: SIZE, borderRadius: SIZE / 2, alignItems: 'center', justifyContent: 'center' },
});
