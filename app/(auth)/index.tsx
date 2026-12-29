import { StatusBar } from 'expo-status-bar';
import { HousePlus, KeyRound, UserRound } from 'lucide-react-native';
import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { DishWall, FenneName } from '@/components/account/dish-wall';
import { Text } from '@/components/native/text';
import { BigButton } from '@/components/ui/options';
import { photoTopShade } from '@/constants/colors';
import { MARGIN } from '@/constants/design';
import { useSession } from '@/hooks/use-session';
import { useStart } from '@/data/account';
import { useColors } from '@/hooks/use-styles';
import { hideMessage, showError } from '@/lib/message';
import { openSheet } from '@/lib/sheets';

/** Three ways into the app. Somebody new is in it at once, and one recipe leads from there. */
export default function WelcomeScreen() {
  const { t } = useTranslation('account');
  const c = useColors();
  const { top, bottom } = useSafeAreaInsets();
  const { hasExpired } = useSession();
  const start = useStart();

  // "Cofnij" of the last session would have nobody to work for.
  useEffect(hideMessage, []);
  // Nobody asked to leave, so it says at once why the app is gone.
  useEffect(() => {
    if (hasExpired) void openSheet('log-in');
  }, [hasExpired]);

  const begin = () => start.mutate({ name: t('default_name') }, { onError: (error) => showError(error, t) });
  const open = (sheet: 'log-in' | 'start-with-code') => {
    if (!start.isPending) void openSheet(sheet);
  };
  return (
    <View style={{ flex: 1, backgroundColor: c.page, paddingBottom: bottom + 12 }}>
      {/* The clock is readable also on a white plate. */}
      <StatusBar style="light" />
      <View style={{ flex: 1 }}>
        <DishWall />
        <View pointerEvents="none" style={[s.shade, { height: top + 44 }]} />
      </View>
      <View style={s.content}>
        <View style={{ gap: 2 }}>
          <FenneName />
          <Text variant="title2" color="onSurfaceMuted" maxFontSizeMultiplier={1.4}>{t('welcome')}</Text>
        </View>
        <View style={{ gap: 8 }}>
          <BigButton text={t('start')} Icon={HousePlus} isBusy={start.isPending} onPress={begin} />
          <BigButton isQuiet text={t('have_account')} Icon={UserRound} onPress={() => open('log-in')} />
          <BigButton isQuiet text={t('have_code')} Icon={KeyRound} onPress={() => open('start-with-code')} />
        </View>
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  shade: { position: 'absolute', top: 0, left: 0, right: 0, experimental_backgroundImage: photoTopShade },
  content: { paddingHorizontal: MARGIN, gap: 24 },
});
