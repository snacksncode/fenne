import { Menu } from 'lucide-react-native';
import { type ReactNode, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import { GestureDetector, type NativeGesture, type PanGestureActiveEvent, usePanGesture } from 'react-native-gesture-handler';
import Animated, { type SharedValue, useAnimatedStyle, useReducedMotion, useSharedValue, withSpring } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { capitalize } from 'remeda';
import { MovingView } from '@/components/native/moving-view';
import { Text } from '@/components/native/text';
import { DishPhoto } from '@/components/ui/dish-photo';
import { mealIcons } from '@/components/ui/meal-icons';
import { CARD_RADIUS, MARGIN } from '@/constants/design';
import { appear, spring, vanish } from '@/constants/motion';
import type { MealDTO } from '@/data/meals';
import type { RecipeDTO } from '@/data/recipes';
import { formatDay } from '@/date-tools';
import { useColors, useMealColors } from '@/hooks/use-styles';
import { useToday } from '@/hooks/use-today';
import { tied } from '@/utils/tied';

const PHOTO = 48;
/** The date before the dishes of a day. */
export const DATE = 48;
/** The names grow at most this much, always in two lines. */
const MOST = 1.6;
/** A held dish is moved this much from its place, so that the outline under it can always be seen. */
const LIFT = { x: -8, y: -12 };

const linesAt = (fontScale: number) => (fontScale > 1.3 ? 3 : 2);
/** The height of a row depends only on the size of text in the phone. */
export const useRowHeight = () => {
  const { fontScale } = useWindowDimensions();
  return Math.max(66, Math.ceil(22 * linesAt(fontScale) * Math.min(fontScale, MOST)) + 16);
};

/** Everything about the finger. It lives on the UI thread, React hears only about a new day. Days are their places on the list. */
export type Drag = {
  /** The height of a row. */
  row: number;
  active: SharedValue<number | null>;
  x: SharedValue<number>;
  y: SharedValue<number>;
  /** Where the finger is on the screen. Null when nothing is held. */
  finger: SharedValue<number | null>;
  /** From the top of the row to the finger, together with the scroll. */
  grip: SharedValue<number>;
  offset: SharedValue<number>;
  /** The day under the held dish, and where every day ends. */
  day: SharedValue<number>;
  ends: SharedValue<number[]>;
  onDay: (id: number, day: number) => void;
};

export function follow({ row, active, y, finger, grip, offset, day, ends, onDay }: Drag) {
  'worklet';
  const id = active.get();
  const at = finger.get();
  if (id === null || at === null) return;
  const top = at + offset.get() - grip.get();
  y.set(top);
  const found = ends.get().findIndex((end) => top + row / 2 < end);
  const next = found < 0 ? ends.get().length - 1 : found;
  if (next === day.get()) return;
  day.set(next);
  scheduleOnRN(onDay, id, next);
}

type Props = {
  dish: MealDTO;
  recipe?: RecipeDTO;
  day: number;
  y: number;
  isHeld: boolean;
  isOnTop: boolean;
  isMarked: boolean;
  drag: Drag;
  scroll: NativeGesture;
  onGrab: () => void;
  onDrop: (day: number) => void;
  /** Without a finger. There may be no such day. */
  onMove: (day: number) => void;
};

/**
 * Lies at `y` and slides there whenever it changes, unless it is held. Then it follows the finger. The whole row starts the
 * drag after a moment, the handle at once.
 */
export function ArrangeRow({ dish, recipe, day, y, isHeld, isOnTop, isMarked, drag, scroll, onGrab, onDrop, onMove }: Props) {
  const { t, i18n } = useTranslation(['meals', 'common']);
  const { fontScale } = useWindowDimensions();
  const c = useColors();
  const today = useToday();
  const { id } = dish;
  const name = dish.name.trim();
  const left = useSharedValue(0);
  const top = useSharedValue(y);
  useEffect(() => {
    if (isHeld) return;
    left.set(withSpring(0, spring));
    top.set(withSpring(y, spring));
  }, [isHeld, y, left, top]);

  const start = ({ absoluteY }: PanGestureActiveEvent) => {
    'worklet';
    if (drag.active.get() !== null) return;
    drag.x.set(left.get());
    drag.y.set(top.get());
    drag.finger.set(absoluteY);
    drag.grip.set(absoluteY + drag.offset.get() - top.get());
    drag.day.set(day);
    drag.active.set(id);
    scheduleOnRN(onGrab);
  };
  const update = ({ absoluteY, changeX }: PanGestureActiveEvent) => {
    'worklet';
    if (drag.active.get() !== id) return;
    drag.x.set(drag.x.get() + changeX);
    drag.finger.set(absoluteY);
    follow(drag);
  };
  const finish = () => {
    'worklet';
    if (drag.active.get() !== id) return;
    left.set(drag.x.get());
    top.set(drag.y.get());
    drag.active.set(null);
    drag.finger.set(null);
    scheduleOnRN(onDrop, drag.day.get());
  };
  const hold = usePanGesture({ maxPointers: 1, activateAfterLongPress: 180, onActivate: start, onUpdate: update, onFinalize: finish });
  const pull = usePanGesture({ maxPointers: 1, minDistance: 0, block: scroll, onActivate: start, onUpdate: update, onFinalize: finish });

  const place = useAnimatedStyle(() => {
    const isActive = drag.active.get() === id;
    return { transform: [{ translateX: isActive ? drag.x.get() : left.get() }, { translateY: isActive ? drag.y.get() : top.get() }] };
  });
  return (
    <GestureDetector gesture={hold}>
      <Animated.View
        accessible
        accessibilityRole="adjustable"
        accessibilityLabel={`${name}, ${t(`categories.${dish.category}`).toLocaleLowerCase()}`}
        accessibilityValue={{ text: capitalize([dish.date === today && t('common:today'), formatDay(dish.date, i18n.language)].filter(Boolean).join(', ')) }}
        accessibilityActions={[{ name: 'increment', label: t('day_later') }, { name: 'decrement', label: t('day_earlier') }]}
        onAccessibilityAction={({ nativeEvent }) => onMove(day + (nativeEvent.actionName === 'increment' ? 1 : -1))}
        style={[s.placed, { height: drag.row, zIndex: isHeld ? 3 : isOnTop ? 2 : 1 }, place]}
      >
        <Lifted isHeld={isHeld}>
          {isMarked && <MovingView entering={appear} exiting={vanish} style={[s.marked, { backgroundColor: c.marked }]} />}
          <Picture dish={dish} recipe={recipe} behind={isHeld ? c.floating : isMarked ? c.marked : c.card} />
          <Text variant="headline" numberOfLines={linesAt(fontScale)} maxFontSizeMultiplier={MOST} style={s.name}>{tied(name)}</Text>
          <GestureDetector gesture={pull}>
            <View style={s.handle}><Menu size={22} color={isHeld ? c.onSurface : c.onSurfaceFaint} strokeWidth={2.2} /></View>
          </GestureDetector>
        </Lifted>
      </Animated.View>
    </GestureDetector>
  );
}

function Lifted({ isHeld, children }: { isHeld: boolean; children: ReactNode }) {
  const c = useColors();
  const isStill = useReducedMotion();
  return (
    <Animated.View
      style={[
        s.row,
        {
          borderColor: isHeld ? c.active : 'transparent',
          backgroundColor: isHeld ? c.floating : 'transparent',
          transform: [{ translateX: isHeld ? LIFT.x : 0 }, { translateY: isHeld ? LIFT.y : 0 }, { scale: isHeld ? 1.02 : 1 }],
          transitionProperty: 'transform',
          transitionDuration: isStill ? 0 : 160,
          transitionTimingFunction: 'ease-out',
        },
      ]}
    >
      {children}
    </Animated.View>
  );
}

/** `behind` is the color of its row, so that the symbol of the time is cut out of the photo. */
function Picture({ dish: { category }, recipe, behind }: { dish: MealDTO; recipe?: RecipeDTO; behind: string }) {
  const { tile, onTile } = useMealColors()[category];
  const Icon = mealIcons[category];
  return (
    <View>
      <DishPhoto recipe={recipe} signSize={26} style={s.photo} />
      <View style={[s.time, { backgroundColor: tile, borderColor: behind }]}>
        <Icon size={13} color={onTile} strokeWidth={2.4} />
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  placed: { position: 'absolute', left: MARGIN + DATE, right: MARGIN, top: 0 },
  handle: { alignSelf: 'stretch', width: 48, alignItems: 'center', justifyContent: 'center' },
  row: { flex: 1, flexDirection: 'row', alignItems: 'center', paddingLeft: 10, borderWidth: 1.5, borderRadius: CARD_RADIUS, borderCurve: 'continuous' },
  // Together with the border of the row it is as large as the dashed place.
  marked: { position: 'absolute', left: 2.5, right: 2.5, top: 2.5, bottom: 2.5, borderRadius: 20, borderCurve: 'continuous' },
  photo: { width: PHOTO, height: PHOTO, borderRadius: 14, borderCurve: 'continuous' },
  time: { position: 'absolute', right: -7, bottom: -5, width: 26, height: 26, borderRadius: 13, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
  name: { flex: 1, marginLeft: 17 },
});
