import { useQueryClient } from '@tanstack/react-query';
import { type ComponentType, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { AccessibilityInfo, Platform, RefreshControl, type RefreshControlProps, StyleSheet, View } from 'react-native';
import Animated, { Easing, Extrapolation, interpolate, ReduceMotion, type SharedValue, useAnimatedProps, useAnimatedReaction, useAnimatedStyle, useSharedValue, withDelay, withRepeat, withSpring, withTiming } from 'react-native-reanimated';
import { Path, Svg } from 'react-native-svg';
import { scheduleOnRN } from 'react-native-worklets';
import { TICK, TICK_LENGTH } from '@/components/native/check';
import { SignPicture } from '@/components/ui/dish-signs';
import { check, out, pop } from '@/constants/motion';
import { fetchAgain } from '@/data/keys';
import { useColors } from '@/hooks/use-styles';
import type { Sign } from '@/lib/dish-signs';
import { showError } from '@/lib/message';

type Place = {
  scrolled: SharedValue<number>;
  /** Where the free space above the content begins and where the content does, from the top of the screen. The pot is in the middle between the two. */
  from: number;
  to: number;
  /** The one from the gesture handler, for its own scroll. */
  Control?: ComponentType<RefreshControlProps>;
};

/**
 * Pulling a tab down fetches everything again. The system watches the finger and holds the page open. On iOS a pot is
 * seen there, which turns into a ring while it waits, and Android has its own sign, in our colors. Put `pot` before the
 * scroll, so that it lies under the content.
 */
export function usePull({ scrolled, from, to, Control = RefreshControl }: Place) {
  const { t } = useTranslation();
  const c = useColors();
  const client = useQueryClient();
  const [state, setState] = useState<State>('still');
  /** Its drawing is heavy and every day of the Menu has one, so it is there only from the first pull on. */
  const [isPulled, setIsPulled] = useState(false);
  useAnimatedReaction(
    () => scrolled.get() < 0,
    (isBelow) => {
      if (isBelow && !isPulled) scheduleOnRN(setIsPulled, true);
    }
  );
  const pull = async () => {
    if (state !== 'still') return;
    setState('fetching');
    // The answer often comes at once, and then nobody would see that anything has happened.
    const [error] = await Promise.all([fetchAgain(client), wait(SHORTEST)]);
    if (error) showError(error, t, { what: t('not_refreshed') });
    else {
      setState('done');
      AccessibilityInfo.announceForAccessibility(t('refreshed'));
      await wait(SEEN);
    }
    setState('still');
  };
  return {
    pot: Platform.OS === 'ios' && isPulled && <Pot scrolled={scrolled} state={state} from={from} to={to} />,
    refreshControl: (
      <Control
        refreshing={state !== 'still'}
        onRefresh={() => void pull()}
        accessibilityLabel={t('refresh')}
        tintColor="transparent"
        colors={[c.accentIcon]}
        progressBackgroundColor={c.floating}
        // On iOS it would move the space that is held open.
        progressViewOffset={Platform.OS === 'android' ? from : undefined}
      />
    ),
  };
}

type State = 'still' | 'fetching' | 'done';
const wait = (time: number) => new Promise((resolve) => setTimeout(resolve, time));
const SHORTEST = 1000;
/** For seeing that everything is here. */
const SEEN = 900;
/** The pull between one ingredient and the next, and from above the pot into it. The last one is there when the system begins to fetch. */
const EACH = 26;
const FALL = 48;
const SIZE = 34;
/** Of the symbol, which is 24 of them wide, and how many are free around it for the open lid. */
const UNIT = SIZE / 24;
const FREE = 10;
const INGREDIENT = 16;
const INSIDE: Sign[] = ['carrot', 'tomato', 'leaf'];

type PotProps = Pick<Place, 'scrolled' | 'from' | 'to'> & { state: State };

/** The ingredients fall into it while the page is pulled. Then its lines turn into a ring that goes round until everything is here, and gives its place to the same checked circle as on the lists. */
function Pot({ scrolled, state, from, to }: PotProps) {
  /** From 0, a pot, to 1, a ring. It stays one until it is out of sight. */
  const ring = useSharedValue(0);
  /** The ring fades, and in its place comes a checked circle, whose tick is drawn when it is there. */
  const faded = useSharedValue(0);
  const come = useSharedValue(0);
  const drawn = useSharedValue(0);
  const turn = useSharedValue(0);
  /** The furthest it has been pulled this time. */
  const furthest = useSharedValue(0);
  useAnimatedReaction(
    () => Math.max(0, -scrolled.get()),
    (pulled) => {
      if (pulled === 0 || pulled > furthest.get()) furthest.set(pulled);
    }
  );
  useEffect(() => {
    if (state === 'done') {
      faded.set(withTiming(1, check));
      come.set(withDelay(30, withSpring(1, pop)));
      drawn.set(withDelay(200, withTiming(1, { duration: 300, easing: out })));
    }
    if (state !== 'fetching') return;
    ring.set(withSpring(1, { duration: 250, dampingRatio: 1 }));
    turn.set(0);
    // Also with reduced motion, as the system's own does: it says that something is happening.
    turn.set(withRepeat(withTiming(360, { duration: 850, easing: Easing.linear, reduceMotion: ReduceMotion.Never }), -1, false, undefined, ReduceMotion.Never));
  }, [state, ring, faded, come, drawn, turn]);
  useAnimatedReaction(
    () => scrolled.get() >= 0 && state === 'still',
    (isGone) => {
      if (!isGone) return;
      ring.set(0);
      faded.set(0);
      come.set(0);
      drawn.set(0);
      turn.set(0);
    }
  );

  const place = useAnimatedStyle(() => {
    const pulled = Math.max(0, -scrolled.get());
    return {
      opacity: interpolate(pulled, [12, 40], [0, 1], Extrapolation.CLAMP),
      transform: [{ translateY: (from + to + pulled - SIZE) / 2 }, { scale: interpolate(pulled, [12, 56], [0.8, 1], Extrapolation.CLAMP) }],
    };
  });
  const round = useAnimatedStyle(() => ({ opacity: 1 - faded.get(), transform: [{ rotate: `${turn.get()}deg` }, { scale: 1 - 0.2 * faded.get() }] }));
  return (
    <Animated.View pointerEvents="none" accessibilityElementsHidden style={[s.place, place]}>
      <View style={{ width: SIZE, height: SIZE }}>
        {INSIDE.map((sign, at) => <Falling key={sign} sign={sign} at={at} scrolled={scrolled} furthest={furthest} />)}
        <Animated.View style={[s.round, round]}>
          <Svg {...whole}>{LINES.map((line) => <Line key={line.at} line={line} scrolled={scrolled} ring={ring} />)}</Svg>
        </Animated.View>
        <Checked come={come} drawn={drawn} />
      </View>
    </Animated.View>
  );
}

type Point = readonly [x: number, y: number];
const straight = ([x1, y1]: Point, [x2, y2]: Point): Point[] => Array.from({ length: 16 }, (_, at) => [x1 + ((x2 - x1) * at) / 15, y1 + ((y2 - y1) * at) / 15]);
const side: Point[] = [[20, 12], [20, 14.7], [20, 17.4], [20, 20], [19.85, 20.77], [19.41, 21.41], [18.77, 21.85], [18, 22], [15, 22]];

/** The symbol of a pot from Lucide, as the points on its four lines: the pot itself, the top of the lid, the lid and the edge. */
const LINES: { /** Its quarter of the ring. */ at: number; points: Point[]; isLid?: boolean; isFilled?: boolean; /** The end of a ring that goes round is paler. */ opacity: number }[] = [
  // First, because its color would cover a half of the edge.
  { at: 3, isFilled: true, opacity: 1, points: [...side, [12, 22], ...side.toReversed().map(([x, y]): Point => [24 - x, y])] },
  { at: 0, isLid: true, opacity: 0.2, points: [[8.86, 6.78], [8.41, 4.97], [8.35, 4.44], [8.45, 3.85], [8.72, 3.31], [9.14, 2.89], [9.86, 2.54], [11.8, 2.06], [12.6, 2.02], [13.17, 2.2], [13.66, 2.54], [14.03, 3.01], [14.24, 3.57], [14.68, 5.32]] },
  { at: 1, isLid: true, opacity: 0.42, points: straight([4, 8], [20, 4]) },
  { at: 2, opacity: 0.7, points: straight([2, 12], [22, 12]) },
];
const MIDDLE = { x: 12, y: 13 };
const RADIUS = 8.5;
/** From edge to edge, with its line. */
const RING = (RADIUS + 1) * 2 * UNIT;
/** Of a quarter of the ring, with some room before the next one. */
const PART = (62 * Math.PI) / 180;
/** How far the lid opens on its left side. */
const OPEN = (-34 * Math.PI) / 180;

const AnimatedPath = Animated.createAnimatedComponent(Path);
const whole = { width: (FREE + 24 + FREE) * UNIT, height: (FREE + 24 + FREE) * UNIT, viewBox: `${-FREE} ${-FREE} ${FREE + 24 + FREE} ${FREE + 24 + FREE}` };

/** One line of the pot, which is also a quarter of the ring. */
function Line({ line, scrolled, ring }: { line: (typeof LINES)[number]; scrolled: SharedValue<number>; ring: SharedValue<number> }) {
  const c = useColors();
  const { at, points, isLid, isFilled, opacity } = line;
  const shape = useAnimatedProps(() => {
    const part = ring.get();
    const open = isLid ? interpolate(-scrolled.get(), [30, 64], [0, 1], Extrapolation.CLAMP) : 0;
    const cos = Math.cos(OPEN * open);
    const sin = Math.sin(OPEN * open);
    const begin = Math.PI + (at * Math.PI) / 2 + (Math.PI / 2 - PART) / 2;
    let d = '';
    for (let index = 0; index < points.length; index++) {
      const [x, y] = points[index]!;
      const lidX = 4 + (x - 4) * cos - (y - 8) * sin;
      const lidY = 8 + (x - 4) * sin + (y - 8) * cos - 2.6 * open;
      const angle = begin + (PART * index) / (points.length - 1);
      const toX = MIDDLE.x + RADIUS * Math.cos(angle);
      const toY = MIDDLE.y + RADIUS * Math.sin(angle);
      d += `${index ? 'L' : 'M'}${(lidX + (toX - lidX) * part).toFixed(2)} ${(lidY + (toY - lidY) * part).toFixed(2)}`;
    }
    return { d, strokeOpacity: 1 + (opacity - 1) * part, fillOpacity: isFilled ? 1 - part : 0 };
  });
  // The color of the page hides what has fallen in.
  return <AnimatedPath animatedProps={shape} fill={c.page} stroke={c.accentIcon} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />;
}

/** `Check` as large as the ring. It pops in, and then its tick is drawn. */
function Checked({ come, drawn }: { come: SharedValue<number>; drawn: SharedValue<number> }) {
  const c = useColors();
  const disc = useAnimatedStyle(() => ({ opacity: Math.min(come.get() * 3, 1), transform: [{ scale: 0.5 + 0.5 * come.get() }] }));
  // A round line cap would leave a dot.
  const tick = useAnimatedProps(() => ({ strokeDashoffset: TICK_LENGTH * (1 - drawn.get()), opacity: drawn.get() > 0.05 ? 1 : 0 }));
  return (
    <Animated.View style={[s.checked, { backgroundColor: c.pill }, disc]}>
      <Svg width={RING} height={RING} viewBox="2 2 24 24">
        <AnimatedPath d={TICK} fill="none" stroke={c.onPill} strokeWidth={2.6} strokeLinecap="round" strokeLinejoin="round" strokeDasharray={TICK_LENGTH} animatedProps={tick} />
      </Svg>
    </Animated.View>
  );
}

/** One after another they fall in from above, as far as the page is pulled. */
function Falling({ sign, at, scrolled, furthest }: { sign: Sign; at: number; scrolled: SharedValue<number>; furthest: SharedValue<number> }) {
  const fall = useAnimatedStyle(() => {
    const begin = 36 + at * EACH;
    const part = interpolate(-scrolled.get(), [begin, begin + FALL], [0, 1], Extrapolation.CLAMP);
    return {
      // What is once in the pot does not come out of it.
      opacity: furthest.get() >= begin + FALL ? 0 : interpolate(part, [0, 0.2, 0.8, 0.95], [0, 1, 1, 0], Extrapolation.CLAMP),
      // From the side on which the lid is open.
      transform: [{ translateX: 14 - 8 * part + (at - 1) * 5 * part }, { translateY: -24 + (SIZE / 2 + 24) * part * part }, { rotate: `${(at - 1) * 40 * part}deg` }],
    };
  });
  return <Animated.View style={[s.inside, fall]}><SignPicture sign={sign} size={INGREDIENT} /></Animated.View>;
}

const s = StyleSheet.create({
  place: { position: 'absolute', top: 0, left: 0, right: 0, alignItems: 'center' },
  // Around the middle of the ring.
  round: { position: 'absolute', left: -FREE * UNIT, top: -FREE * UNIT, transformOrigin: [(FREE + MIDDLE.x) * UNIT, (FREE + MIDDLE.y) * UNIT, 0] },
  checked: { position: 'absolute', left: MIDDLE.x * UNIT - RING / 2, top: MIDDLE.y * UNIT - RING / 2, borderRadius: RING / 2 },
  inside: { position: 'absolute', left: (SIZE - INGREDIENT) / 2, top: 0 },
});
