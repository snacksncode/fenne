import { Image } from 'expo-image';
import { useAtomValue } from 'jotai';
import { Check, ChevronRight, X } from 'lucide-react-native';
import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View, type ViewStyle } from 'react-native';
import Animated, { type AnimatedStyle, FadeIn, SlideInDown, SlideOutDown, useAnimatedProps, useReducedMotion, useSharedValue, withDelay, withTiming } from 'react-native-reanimated';
import { Circle, Svg } from 'react-native-svg';
import { Glass } from '@/components/native/glass';
import { Text } from '@/components/native/text';
import { Touch } from '@/components/native/touch';
import { isDockDimmedAtom } from '@/components/ui/bars';
import { DishPhoto, type Pictured } from '@/components/ui/dish-photo';
import { FLOAT } from '@/constants/design';
import { appear, out, vanish } from '@/constants/motion';
import { firstPhoto } from '@/lib/first-recipe';
import type { GuideStep } from '@/hooks/use-guide';
import { useColors } from '@/hooks/use-styles';
import { seenPart, seePart, stopGuide } from '@/lib/guide';
import { haptics } from '@/lib/haptics';

export const GUIDE_HEIGHT = 68;
const RING = 52;
const LINE = 4;
const RADIUS = (RING - LINE) / 2;
/** A bit more than the way around, or a tiny gap stays where it ends. */
const AROUND = 2 * Math.PI * RADIUS + 2;
const PHOTO = RING - 2 * LINE - 4;

const parts: Record<GuideStep, number> = { recipe: 0, plan: 1 / 3, shop: 2 / 3, done: 1 };
const AnimatedCircle = Animated.createAnimatedComponent(Circle);

type Props = {
  step: GuideStep;
  /** The dish that goes through the app. Before it is saved, the one to begin with. */
  recipe?: Pictured;
  /** From the bottom of the screen. */
  bottom: number;
  /** Takes it away with the tabs. */
  away?: AnimatedStyle<ViewStyle>;
  onPress: () => void;
};

/** One dish leads somebody new through the app: its photo, how far it is and what to do next. Touching it goes there. */
export function GuideBar({ step, recipe, bottom, away, onPress }: Props) {
  const { t } = useTranslation();
  const isDimmed = useAtomValue(isDockDimmedAtom);
  const c = useColors();
  const isStill = useReducedMotion();
  const isDone = step === 'done';
  const words = (
    <>
      <View style={s.ring}>
        {recipe ? <DishPhoto recipe={recipe} signSize={24} style={s.photo} /> : <Image source={firstPhoto} contentFit="cover" style={s.photo} />}
        <Ring part={parts[step]} />
        {isDone && (
          <Animated.View entering={FadeIn.delay(700).duration(200)} style={[s.photo, s.check, { backgroundColor: c.done }]}>
            <Check size={24} color={c.onDone} strokeWidth={3} />
          </Animated.View>
        )}
      </View>
      <Animated.View key={step} entering={FadeIn.duration(260)} style={{ flex: 1 }}>
        <Text variant="headline" numberOfLines={2} maxFontSizeMultiplier={1.3} accessibilityLiveRegion="polite">{t(`guide.${step}`)}</Text>
      </Animated.View>
    </>
  );
  return (
    <Animated.View pointerEvents="box-none" style={[s.place, { bottom, transitionProperty: 'bottom', transitionDuration: isStill ? 0 : 240, transitionTimingFunction: 'ease-out' }]}>
      <Animated.View entering={SlideInDown.delay(350).duration(460).easing(out)} exiting={SlideOutDown.duration(260)} style={away}>
        <Glass isAlive style={s.bar}>
          {isDone ? (
            <View style={[s.inside, { flex: 1, paddingRight: 20 }]}>{words}</View>
          ) : (
            <>
              <Touch accessibilityLabel={t(`guide.${step}`)} onPress={() => { haptics.tap(); onPress(); }} containerStyle={{ flex: 1 }} style={s.inside}>
                {words}
                <ChevronRight size={22} color={c.accentIcon} strokeWidth={2.6} />
              </Touch>
              <Touch accessibilityLabel={t('close')} onPress={stopGuide} style={s.close}>
                <X size={20} color={c.onSurfaceMuted} strokeWidth={2.2} />
              </Touch>
            </>
          )}
        </Glass>
        {isDimmed && <Animated.View pointerEvents="none" entering={appear} exiting={vanish} style={[StyleSheet.absoluteFill, { borderRadius: GUIDE_HEIGHT / 2, backgroundColor: c.scrim }]} />}
      </Animated.View>
    </Animated.View>
  );
}

/** Goes on from where it was last seen, and turns green when it is whole. */
function Ring({ part }: { part: number }) {
  const c = useColors();
  const shown = useSharedValue(seenPart());
  useEffect(() => {
    seePart(part);
    shown.set(withDelay(500, withTiming(part, { duration: 700, easing: out })));
  }, [part, shown]);
  const line = useAnimatedProps(() => ({ strokeDashoffset: AROUND * (1 - shown.get()), strokeOpacity: shown.get() > 0.01 ? 1 : 0 }));
  const circle = { cx: RING / 2, cy: RING / 2, r: RADIUS, strokeWidth: LINE, fill: 'none' };
  return (
    <Svg width={RING} height={RING} style={s.line}>
      <Circle {...circle} stroke={c.control} />
      <AnimatedCircle {...circle} animatedProps={line} stroke={part === 1 ? c.done : c.primary} strokeDasharray={AROUND} strokeLinecap="round" />
    </Svg>
  );
}

const s = StyleSheet.create({
  place: { position: 'absolute', left: FLOAT, right: FLOAT },
  bar: { minHeight: GUIDE_HEIGHT, borderRadius: GUIDE_HEIGHT / 2, flexDirection: 'row', alignItems: 'center' },
  inside: { minHeight: GUIDE_HEIGHT, flexDirection: 'row', alignItems: 'center', gap: 12, paddingLeft: 8 },
  ring: { width: RING, height: RING, alignItems: 'center', justifyContent: 'center' },
  // From the top, not from three o'clock.
  line: { position: 'absolute', top: 0, left: 0, transform: [{ rotate: '-90deg' }] },
  photo: { width: PHOTO, height: PHOTO, borderRadius: PHOTO / 2 },
  check: { position: 'absolute', alignItems: 'center', justifyContent: 'center' },
  close: { width: 48, height: GUIDE_HEIGHT, paddingRight: 4, alignItems: 'center', justifyContent: 'center' },
});
