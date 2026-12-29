import { Image } from 'expo-image';
import { useAtomValue } from 'jotai';
import { Check, ChevronRight, X } from 'lucide-react-native';
import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View, type ViewStyle } from 'react-native';
import Animated, { type AnimatedStyle, useAnimatedProps, useReducedMotion, useSharedValue, withTiming } from 'react-native-reanimated';
import { Circle, Svg } from 'react-native-svg';
import { Glass } from '@/components/native/glass';
import { FloatingView } from '@/components/native/moving-view';
import { Text } from '@/components/native/text';
import { Touch } from '@/components/native/touch';
import { isDockDimmedAtom } from '@/components/ui/bars';
import { DishPhoto, type Pictured } from '@/components/ui/dish-photo';
import { FLOAT } from '@/constants/design';
import { appear, fillRing, rise, sink, unroll, vanish } from '@/constants/motion';
import { firstPhoto } from '@/lib/first-recipe';
import type { GuideStep } from '@/hooks/use-guide';
import { useColors } from '@/hooks/use-styles';
import { seenPart, seePart, stopGuide } from '@/lib/guide';
import { haptics } from '@/lib/haptics';

export const GUIDE_HEIGHT = 68;
const RING = 52;
const LINE = 4;
const RADIUS = (RING - LINE) / 2;
const AROUND = 2 * Math.PI * RADIUS + 2;
const PHOTO = RING - 2 * LINE - 4;

const parts: Record<GuideStep, number> = { recipe: 0, plan: 1 / 3, shop: 2 / 3, done: 1 };
const AnimatedCircle = Animated.createAnimatedComponent(Circle);

type Props = {
  step: GuideStep;
  recipe?: Pictured;
  bottom: number;
  away?: AnimatedStyle<ViewStyle>;
  onPress: () => void;
};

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
          <FloatingView entering={appear} style={[s.photo, s.check, { backgroundColor: c.done }]}>
            <Check size={24} color={c.onDone} strokeWidth={3} />
          </FloatingView>
        )}
      </View>
      <FloatingView key={step} entering={appear} style={{ flex: 1 }}>
        <Text variant="headline" numberOfLines={2} maxFontSizeMultiplier={1.3} accessibilityLiveRegion="polite">{t(`guide.${step}`)}</Text>
      </FloatingView>
    </>
  );
  return (
    <Animated.View pointerEvents="box-none" style={[s.place, { bottom, transitionProperty: 'bottom', transitionDuration: isStill ? 0 : unroll.duration, transitionTimingFunction: 'ease-out' }]}>
      <FloatingView entering={rise} exiting={sink} style={away}>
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
        {isDimmed && <FloatingView pointerEvents="none" entering={appear} exiting={vanish} style={[StyleSheet.absoluteFill, { borderRadius: GUIDE_HEIGHT / 2, backgroundColor: c.scrim }]} />}
      </FloatingView>
    </Animated.View>
  );
}

function Ring({ part }: { part: number }) {
  const c = useColors();
  const shown = useSharedValue(seenPart());
  useEffect(() => {
    seePart(part);
    shown.set(withTiming(part, fillRing));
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
  line: { position: 'absolute', top: 0, left: 0, transform: [{ rotate: '-90deg' }] },
  photo: { width: PHOTO, height: PHOTO, borderRadius: PHOTO / 2 },
  check: { position: 'absolute', alignItems: 'center', justifyContent: 'center' },
  close: { width: 48, height: GUIDE_HEIGHT, paddingRight: 4, alignItems: 'center', justifyContent: 'center' },
});
