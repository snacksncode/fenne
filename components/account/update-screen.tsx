import { Image } from 'expo-image';
import { SplashScreen } from 'expo-router';
import { ArrowDownToLine } from 'lucide-react-native';
import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { AppState, Linking, Platform, StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withSpring } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Text } from '@/components/native/text';
import { SignPicture } from '@/components/ui/dish-signs';
import { BigButton } from '@/components/ui/options';
import { MARGIN } from '@/constants/design';
import { pop } from '@/constants/motion';
import { useColors, useMealColors } from '@/hooks/use-styles';
import { api } from '@/lib/api';
import type { Sign } from '@/lib/dish-signs';

const STORE = Platform.select({ ios: 'https://apps.apple.com/app/id6759224212', default: 'https://play.google.com/store/apps/details?id=com.snacksncode.fenne' });

/** Around the fox, none of them behind it: the part of the width and of the height, and the turn. */
const food: [Sign, left: number, top: number, turn: number][] = [
  ['tomato', 0.1, 0.17, -12], ['pasta', 0.37, 0.14, 14], ['cheese', 0.63, 0.17, -8], ['carrot', 0.9, 0.15, 16],
  ['egg', 0.22, 0.3, 10], ['broccoli', 0.5, 0.29, -14], ['fish', 0.78, 0.31, 12],
  ['croissant', 0.08, 0.43, -18], ['corn', 0.36, 0.44, 12], ['avocado', 0.65, 0.44, -10], ['shrimp', 0.92, 0.45, 10],
  ['mushroom', 0.08, 0.61, 12], ['cherry', 0.92, 0.62, 14],
];
const SIGN = 42;
const FOX = { width: 284, height: 259 };
/** So much of its chin is behind the page. */
const HIDDEN = 26;

/** In the place of the whole app when the server no longer answers this version. What waited to be sent stays on the phone. */
export function UpdateScreen() {
  const { t } = useTranslation();
  const c = useColors();
  const { breakfast } = useMealColors();
  const { bottom } = useSafeAreaInsets();
  useEffect(() => {
    SplashScreen.hide();
    // Any other answer of the server brings the app back.
    const listener = AppState.addEventListener('change', (state) => state === 'active' && void api.get('/me').catch(() => {}));
    return () => listener.remove();
  }, []);
  return (
    <View style={{ flex: 1, backgroundColor: breakfast.tile }}>
      <View style={{ flex: 1 }}>
        {food.map(([sign, left, top, turn]) => (
          <View key={sign} style={[s.sign, { left: `${left * 100}%`, top: `${top * 100}%`, transform: [{ rotate: `${turn}deg` }] }]}><SignPicture sign={sign} size={SIGN} /></View>
        ))}
        <Fox />
      </View>
      <View style={[s.page, { backgroundColor: c.page, paddingBottom: bottom + 12 }]}>
        <View style={{ gap: 6 }}>
          <Text variant="title" accessibilityRole="header" style={s.words}>{t('update')}</Text>
          <Text color="onSurfaceMuted" style={s.words}>{t('update_detail')}</Text>
        </View>
        <BigButton text={t('update_open')} Icon={ArrowDownToLine} onPress={() => void Linking.openURL(STORE).catch(() => {})} />
      </View>
    </View>
  );
}

/** It looks out from behind the page. */
function Fox() {
  const isStill = useReducedMotion();
  const up = useSharedValue(isStill ? 1 : 0);
  useEffect(() => up.set(withDelay(250, withSpring(1, pop))), [up]);
  const rise = useAnimatedStyle(() => ({ transform: [{ translateY: (1 - up.get()) * FOX.height }] }));
  return <Animated.View style={[s.fox, rise]}><Image source={require('@/assets/images/fox.png')} contentFit="contain" accessible={false} style={FOX} /></Animated.View>;
}

const s = StyleSheet.create({
  sign: { position: 'absolute', marginLeft: -SIGN / 2, marginTop: -SIGN / 2 },
  fox: { position: 'absolute', left: 0, right: 0, bottom: -HIDDEN, alignItems: 'center' },
  page: { borderTopLeftRadius: 36, borderTopRightRadius: 36, borderCurve: 'continuous', paddingTop: 32, paddingHorizontal: MARGIN, gap: 28 },
  words: { textAlign: 'center' },
});
