import { Image } from 'expo-image';
import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Button } from '@/components/native/button';
import { INSET } from '@/components/native/section';
import { Text } from '@/components/native/text';
import { MessageBar } from '@/components/ui/message-bar';
import { useSession } from '@/contexts/session';
import { useStart } from '@/data/account';
import { createStyles } from '@/hooks/use-styles';
import { hideMessage, showError } from '@/lib/message';
import { useSheets } from '@/lib/sheet-context';

/** Three ways into the app. */
export default function WelcomeScreen() {
  const { t } = useTranslation('account');
  const styles = useStyles();
  const insets = useSafeAreaInsets();
  const { hasEverLoggedIn } = useSession();
  const { present } = useSheets();
  const start = useStart();

  // "Cofnij" of the last session would have nobody to work for.
  useEffect(hideMessage, []);
  useEffect(() => {
    if (hasEverLoggedIn) void present('log-in');
  }, [hasEverLoggedIn, present]);

  const begin = () => start.mutate({ name: t('default_name') }, { onError: (error) => showError(error, t) });
  return (
    <ScrollView
      alwaysBounceVertical={false}
      style={styles.screen}
      contentContainerStyle={[styles.content, { paddingTop: insets.top + 20, paddingBottom: insets.bottom + 12 }]}
    >
      <View style={styles.brand}>
        <Image source={require('@/assets/images/icon.png')} style={styles.icon} />
        <Text accessibilityRole="header" maxFontSizeMultiplier={1.4} style={styles.name}>
          Fenne
        </Text>
      </View>
      <View style={styles.ways}>
        <MessageBar />
        <Button variant="main" title={t('start')} isLoading={start.isPending} onPress={begin} />
        <Button title={t('have_account')} onPress={() => void present('log-in')} />
        <Button title={t('have_code')} onPress={() => void present('start-with-code')} />
      </View>
    </ScrollView>
  );
}

const useStyles = createStyles((colors) => ({
  screen: { flex: 1, backgroundColor: colors.page },
  content: { flexGrow: 1, gap: 32, paddingHorizontal: INSET },
  brand: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 20 },
  icon: { width: 120, height: 120, borderRadius: 28, borderCurve: 'continuous' },
  // The only place with the font of the brand.
  name: { fontFamily: 'Satoshi-Black', fontWeight: undefined, fontSize: 48, lineHeight: 58 },
  ways: { gap: 10 },
}));
