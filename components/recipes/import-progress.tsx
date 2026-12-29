import { Image } from 'expo-image';
import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';
import Animated, { cancelAnimation, useAnimatedStyle, useSharedValue, withRepeat, withSpring, withTiming } from 'react-native-reanimated';
import { MovingView } from '@/components/native/moving-view';
import { Spinner } from '@/components/native/spinner';
import { Text } from '@/components/native/text';
import { useIngredientAmount } from '@/components/recipes/ingredient-amount';
import type { useImporting } from '@/components/recipes/use-importing';
import { Swap } from '@/components/ui/swap';
import { CARD_RADIUS } from '@/constants/design';
import { appear, spring } from '@/constants/motion';
import { useColors } from '@/hooks/use-styles';
import { nameOfPage } from '@/lib/page-reader';

const ROW = 46;
/** Whole rows, and half of the next one, so that it is clear that there is more. */
const SHOWN = 4.5;
/** Of the lines that stand where the first ingredients will be, in parts of the width. */
const EMPTY = ['68%', '50%', '62%', '44%', '56%'] as const;

/** A recipe that grows while it is being read: its photo, its name, and one ingredient after another. */
export function ImportProgress({ importing }: { importing: ReturnType<typeof useImporting> }) {
  const { t } = useTranslation('recipes');
  const c = useColors();
  const write = useIngredientAmount();
  const { page, photos, progress, stage } = importing;
  const ingredients = progress.ingredients ?? [];
  const isOpening = stage === 'opening';
  const photo = page?.read?.photo ?? photos[0];
  const name = progress.name ?? (page?.read && nameOfPage(page.read.page));

  const doing = isOpening ? 'import_opening' : progress.checking ? 'import_checking' : progress.text ? 'import_steps' : ingredients.length ? 'import_ingredients' : 'import_reading';
  const top = useSharedValue(0);
  // The last one is always there to see.
  const hidden = Math.max(0, ingredients.length - Math.floor(SHOWN)) * ROW;
  useEffect(() => {
    top.set(withSpring(-hidden, spring));
  }, [hidden, top]);
  const moved = useAnimatedStyle(() => ({ transform: [{ translateY: top.get() }] }));

  return (
    <View style={s.all}>
      <View style={[s.card, { backgroundColor: c.card, borderColor: c.cardOutline }]}>
        {(!!photo || isOpening) && (
          <View style={[s.photo, { backgroundColor: c.tile }]}>
            {!!photo && <Image source={{ uri: photo }} contentFit="cover" transition={250} accessible={false} style={StyleSheet.absoluteFill} />}
          </View>
        )}
        <View style={s.words}>
          <View style={s.name}>
            {name ? <MovingView key={name} entering={appear}><Text variant="title2" numberOfLines={2}>{name}</Text></MovingView> : <Waiting width="60%" height={18} />}
          </View>
          <View accessible={false} importantForAccessibility="no-hide-descendants" accessibilityElementsHidden style={s.list}>
            <Animated.View style={moved}>
              {ingredients.map((one, index) => (
                <MovingView key={index} entering={appear} style={[s.row, { borderColor: c.divider }]}>
                  <Text variant="headline" numberOfLines={1} maxFontSizeMultiplier={1.3} style={s.what}>{one.name}</Text>
                  <Text color="onSurfaceMuted" numberOfLines={1} maxFontSizeMultiplier={1.3}>{write(one)}</Text>
                </MovingView>
              ))}
              {EMPTY.slice(ingredients.length).map((width) => <View key={width} style={[s.row, { borderColor: c.divider }]}><Waiting width={width} height={13} /></View>)}
            </Animated.View>
          </View>
        </View>
      </View>
      <View accessible accessibilityLiveRegion="polite" accessibilityLabel={t(doing)} accessibilityState={{ busy: true }} style={s.doing}>
        <Spinner color={c.active} />
        <Swap id={doing}><Text variant="headline">{t(doing)}</Text></Swap>
      </View>
    </View>
  );
}

/** In the place of words that are not there yet. It breathes, so that nobody thinks that everything has stopped. */
function Waiting({ width, height }: { width: `${number}%`; height: number }) {
  const c = useColors();
  const seen = useSharedValue(1);
  useEffect(() => {
    seen.set(withRepeat(withTiming(0.45, { duration: 900 }), -1, true));
    return () => cancelAnimation(seen);
  }, [seen]);
  const breathing = useAnimatedStyle(() => ({ opacity: seen.get() }));
  return <Animated.View style={[{ width, height, borderRadius: height / 2, backgroundColor: c.control }, breathing]} />;
}

const s = StyleSheet.create({
  all: { gap: 18 },
  card: { borderWidth: 1, borderRadius: CARD_RADIUS, borderCurve: 'continuous', overflow: 'hidden' },
  photo: { height: 168 },
  words: { paddingHorizontal: 18, paddingTop: 14 },
  name: { minHeight: 36, justifyContent: 'center', paddingBottom: 8 },
  list: { height: ROW * SHOWN, overflow: 'hidden' },
  row: { height: ROW, borderTopWidth: 1, flexDirection: 'row', alignItems: 'center', gap: 12 },
  what: { flex: 1 },
  doing: { minHeight: 56, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 12 },
});
