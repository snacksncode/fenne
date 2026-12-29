import { useIsFocused } from 'expo-router';
import { useAtomValue } from 'jotai';
import { ChevronDown, ChevronUp } from 'lucide-react-native';
import { type ReactNode, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';
import { useReanimatedKeyboardAnimation } from 'react-native-keyboard-controller';
import Animated, { interpolate, type SharedValue, useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import { sortBy, sum } from 'remeda';
import { MovingView } from '@/components/native/moving-view';
import { Glass } from '@/components/native/glass';
import { GlassTouch } from '@/components/native/glass-touch';
import { Text } from '@/components/native/text';
import { isDockDimmedAtom } from '@/components/ui/bars';
import { type Counted, LARGEST, RADIUS, TimerClose, TimerControls, TimerRow, TimerTime } from '@/components/ui/timer-row';
import { BAR_GAP, BUTTON_HEIGHT, FLOAT } from '@/constants/design';
import { appear, grow, rise, shrink, sink, thrown, vanish } from '@/constants/motion';
import { type CookingTimer, useTimers } from '@/data/cooking';
import { formatCountdown } from '@/date-tools';
import { useBackButton } from '@/hooks/use-back-button';
import { useColors } from '@/hooks/use-styles';
import { haptics } from '@/lib/haptics';
import { go } from '@/lib/navigation';

/** The round button that folds them, under the last one. */
const FOLD = 48;
/** Between two of them. */
const APART = 12;

/** As high as the main button. */
const useRow = () => Math.round(BUTTON_HEIGHT * Math.min(Math.max(useWindowDimensions().fontScale, 1), LARGEST));
/** What the timers take above the bars at the bottom, no matter how many there are. A screen that has them leaves so much more free space. */
export const useTimersHeight = () => {
  const row = useRow();
  return useTimers().timers.length > 0 ? row + BAR_GAP : 0;
};

const secondsLeft = ({ endsAt, left = 0 }: CookingTimer, now: number) => Math.ceil((endsAt === null ? left : Math.max(0, endsAt - now)) / 1000);

/** Counted from the clock, so it is right also after the phone was locked. Under another screen it stands still. */
function useCounted(timers: CookingTimer[]): Counted[] {
  const isFocused = useIsFocused();
  const count = () => timers.map((timer) => ({ timer, seconds: secondsLeft(timer, Date.now()) }));
  const [shown, setShown] = useState(() => ({ timers, counted: count() }));
  // Started or paused: the right number at once, not with the next tick.
  const isNew = shown.timers !== timers;
  const next = isNew ? { timers, counted: count() } : shown;
  if (isNew) setShown(next);
  useEffect(() => {
    if (!isFocused || timers.every(({ endsAt }) => endsAt === null)) return;
    const interval = setInterval(() => {
      const now = Date.now();
      setShown((last) => {
        const counted = timers.map((timer) => ({ timer, seconds: secondsLeft(timer, now) }));
        return counted.every(({ seconds }, at) => seconds === last.counted[at]?.seconds) ? last : { timers, counted };
      });
    }, 200);
    return () => clearInterval(interval);
  }, [timers, isFocused]);
  return next.counted;
}

/** The same after a pause, which gives it a new id. */
const placeOf = ({ recipe, paragraph, start }: CookingTimer) => `${recipe.id} ${paragraph} ${start}`;

type Props = {
  /** From the bottom of the screen to what they stand on. */
  bottom: number;
  /** A touched one leads to its place in the text, unless the screen knows better. */
  onOpen?: (timer: CookingTimer) => void;
};

/** Everything that is being cooked, floating at the bottom of every screen with a place for it. A few timers take one row, out of which they come as separate pieces of glass. They go away with the bars under the keyboard. */
export function Timers({ bottom, onOpen = go.timer }: Props) {
  const all = useTimers();
  const [isOpen, setIsOpen] = useState(false);
  const c = useColors();
  const isMany = all.timers.length > 1;
  // There is nothing more to open.
  if (isOpen && !isMany) setIsOpen(false);
  useBackButton(isOpen, () => setIsOpen(false));
  return (
    <View pointerEvents="box-none" style={StyleSheet.absoluteFill}>
      {isOpen && (
        <MovingView entering={appear} exiting={vanish} style={[StyleSheet.absoluteFill, { backgroundColor: c.scrim }]}>
          <Pressable accessible={false} onPress={() => setIsOpen(false)} style={{ flex: 1 }} />
        </MovingView>
      )}
      {all.timers.length > 0 && <Stack {...all} bottom={bottom} onOpen={onOpen} isOpen={isOpen && isMany} onToggle={setIsOpen} />}
    </View>
  );
}

type StackProps = Required<Props> & ReturnType<typeof useTimers> & { isOpen: boolean; onToggle: (isOpen: boolean) => void };

function Stack({ timers, bottom, isOpen, onToggle, onOpen, pause, resume, stop }: StackProps) {
  const { t } = useTranslation('recipes');
  const c = useColors();
  const { fontScale } = useWindowDimensions();
  const row = useRow();
  const counted = useCounted(timers);
  const isDimmed = useAtomValue(isDockDimmedAtom);
  const { progress } = useReanimatedKeyboardAnimation();
  const away = useAnimatedStyle(() => ({ transform: [{ translateY: progress.get() * (bottom + BAR_GAP + row + 20) }] }));
  const open = useSharedValue(isOpen ? 1 : 0);
  useEffect(() => open.set(withSpring(isOpen ? 1 : 0, thrown)), [isOpen, open]);

  // Until they are folded, no timer moves away from under the finger, for example after a pause.
  const [isFolded, setIsFolded] = useState(true);
  const [order, setOrder] = useState<string[]>([]);
  if (isOpen && isFolded) {
    setIsFolded(false);
    setOrder(timers.map(placeOf));
  }
  useEffect(() => {
    if (isOpen) return;
    const timeout = setTimeout(() => setIsFolded(true), thrown.duration);
    return () => clearTimeout(timeout);
  }, [isOpen]);
  const all = isFolded ? counted : sortBy(counted, ({ timer }) => (order.includes(placeOf(timer)) ? order.indexOf(placeOf(timer)) : order.length));

  const [first, ...others] = all;
  const isMany = others.length > 0;
  const isOver = first!.seconds === 0;
  const toggle = () => {
    haptics.tap();
    onToggle(!isOpen);
  };
  // Those that ended after the first one have no time to show.
  const left = others.filter((other) => other.seconds > 0);
  // Other times only when they do not cut the name. The button of an ended one and large text need a place too.
  const room = 27 - Number(isOver) * 4 - Number(fontScale > 1.15) * 6 - first!.timer.short.length;
  const times = left.slice(0, isOver || fontScale > 1.15 ? 1 : 2).map((other) => formatCountdown(other.seconds).length);
  const seen = left.slice(0, times.filter((_, at) => sum(times.slice(0, at + 1)) + (others.length > at + 1 ? 2 : 0) <= room).length);
  const unseen = others.length - seen.length;
  return (
    <MovingView pointerEvents="box-none" entering={rise} exiting={sink} style={[s.stack, { bottom: bottom + BAR_GAP }]}>
      <Animated.View pointerEvents="box-none" style={[{ height: isFolded ? row : all.length * (row + APART) + FOLD }, away]}>
      {(isFolded ? [first!] : all).map((each, at) => {
        const { timer, seconds } = each;
        const isFirst = at === 0;
        const isAlone = isFirst && !isOpen;
        const [tint, edge, color] =
          seconds === 0 ? [c.tileDone, c.tileDoneOutline, c.onTileDone] : timer.endsAt === null ? [undefined, undefined, c.onSurface] : [c.pill, c.pillOutline, c.onPill];
        return (
          <Island key={placeOf(timer)} open={open} height={row} place={FOLD + APART + (all.length - 1 - at) * (row + APART)} isFirst={isFirst}>
            <Glass isAlive tint={tint} edge={edge} style={[StyleSheet.absoluteFill, { borderRadius: RADIUS }]}>
              <TimerRow
                timer={timer}
                seconds={seconds}
                color={color}
                height={row}
                // Only an open one has room for a long name.
                name={isMany && isAlone ? timer.short : timer.name}
                onOpen={() => {
                  haptics.select();
                  // The text has to be seen.
                  onToggle(false);
                  onOpen(timer);
                }}
              >
                {isMany && isAlone ? (
                  <MovingView key="others" entering={appear} exiting={vanish} style={[s.others, isOver && { paddingRight: 84 }]}>
                    {seen.map((other) => <TimerTime key={other.timer.id} {...other} color={color} isSmall />)}
                    {unseen > 0 && <Text variant="section" maxFontSizeMultiplier={LARGEST} style={{ color, opacity: 0.85 }}>{`+${unseen}`}</Text>}
                  </MovingView>
                ) : (
                  <TimerControls {...each} color={color} onPause={() => pause(timer)} onResume={() => resume(timer)} onClose={() => stop(timer)} />
                )}
              </TimerRow>
              {isMany && isAlone && (
                <Pressable accessibilityRole="button" accessibilityLabel={t('timers_all')} accessibilityState={{ expanded: false }} onPress={toggle} style={StyleSheet.absoluteFill}>
                  <MovingView entering={appear} exiting={vanish} style={s.arrow}><ChevronUp size={22} color={color} strokeWidth={2.4} /></MovingView>
                </Pressable>
              )}
              {isMany && isAlone && isOver && (
                <View style={[s.close, { height: row }]}><TimerClose timer={timer} color={color} onClose={() => stop(timer)} /></View>
              )}
            </Glass>
          </Island>
        );
      })}
      {isOpen && (
        <MovingView entering={grow} exiting={shrink} style={s.fold}>
          <GlassTouch accessibilityLabel={t('timers_less')} accessibilityState={{ expanded: true }} onPress={toggle} style={s.center}>
            <ChevronDown size={22} color={c.onSurface} strokeWidth={2.4} />
          </GlassTouch>
        </MovingView>
      )}
      {isDimmed && <MovingView pointerEvents="none" entering={appear} exiting={vanish} style={[StyleSheet.absoluteFill, { borderRadius: RADIUS, backgroundColor: c.scrim }]} />}
      </Animated.View>
    </MovingView>
  );
}

type IslandProps = { open: SharedValue<number>; height: number; /** From the bottom, when all are seen. */ place: number; /** The one that is seen also when they are folded. */ isFirst: boolean; children: ReactNode };

/** One timer. All of them come out of the place of the first one and go back there. */
function Island({ open, height, place, isFirst, children }: IslandProps) {
  const at = useSharedValue(place);
  useEffect(() => at.set(withSpring(place, thrown)), [place, at]);
  const moved = useAnimatedStyle(() => ({ transform: [{ translateY: -interpolate(open.get(), [0, 1], [0, at.get()]) }] }));
  return (
    <Animated.View pointerEvents="box-none" style={[s.island, { height, zIndex: isFirst ? 1 : 0 }, moved]}>
      <Animated.View exiting={shrink} style={{ height }}>{children}</Animated.View>
    </Animated.View>
  );
}

const s = StyleSheet.create({
  stack: { position: 'absolute', left: FLOAT, right: FLOAT },
  island: { position: 'absolute', left: 0, right: 0, bottom: 0 },
  // Beside the arrow, and the button of an ended one.
  others: { flexDirection: 'row', gap: 12, paddingRight: 40 },
  arrow: { position: 'absolute', right: 5, top: 0, bottom: 0, width: 44, alignItems: 'center', justifyContent: 'center' },
  close: { position: 'absolute', top: 0, right: 44, justifyContent: 'center' },
  fold: { position: 'absolute', right: 0, bottom: 0, width: FOLD, height: FOLD },
  center: { width: FOLD, height: FOLD, borderRadius: FOLD / 2, alignItems: 'center', justifyContent: 'center' },
});
