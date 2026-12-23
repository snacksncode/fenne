import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ScrollView, View } from 'react-native';
import Animated from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Button } from '@/components/native/button';
import { Fox } from '@/components/native/states';
import { Text } from '@/components/native/text';
import { MessageBar } from '@/components/native/message-bar';
import { MARGIN, type } from '@/constants/design';
import { useSession } from '@/contexts/session';
import { useStart } from '@/data/account';
import { useLargeText } from '@/hooks/use-large-text';
import { createStyles } from '@/hooks/use-styles';
import { hideMessage, showError } from '@/lib/message';
import { useSheets } from '@/lib/sheet-context';

/** Three ways into the app. */
export default function WelcomeScreen() {
  const { t } = useTranslation('account');
  const styles = useStyles();
  const insets = useSafeAreaInsets();
  const isLargeText = useLargeText();
  const { hasEverLoggedIn } = useSession();
  const { present } = useSheets();
  const start = useStart();

  // Under a sheet only the ears of the fox would stick out.
  const [isCovered, setIsCovered] = useState(hasEverLoggedIn);
  const open = async (sheet: 'log-in' | 'start-with-code') => {
    setIsCovered(true);
    await present(sheet);
    setIsCovered(false);
  };

  // "Cofnij" of the last session would have nobody to work for.
  useEffect(hideMessage, []);
  useEffect(() => {
    if (hasEverLoggedIn) void present('log-in').then(() => setIsCovered(false));
  }, [hasEverLoggedIn, present]);

  const begin = () => start.mutate({ name: t('default_name') }, { onError: (error) => showError(error, t) });
  return (
    <ScrollView
      alwaysBounceVertical={false}
      style={styles.screen}
      contentContainerStyle={[styles.content, { paddingTop: insets.top + 20, paddingBottom: insets.bottom + 12 }]}
    >
      <Animated.View style={[styles.brand, isCovered && styles.covered]}>
        <Fox width={176} />
        <Text accessibilityRole="header" maxFontSizeMultiplier={1.4} style={styles.name}>
          Fenne
        </Text>
        <Text color="labelMuted" style={styles.words}>
          {t('welcome')}
        </Text>
      </Animated.View>
      <View style={styles.ways}>
        <MessageBar />
        <Button variant="main" title={t('start')} isLoading={start.isPending} onPress={begin} />
        <View style={[styles.others, isLargeText && styles.stacked]}>
          <Button title={t('have_account')} isDisabled={start.isPending} style={!isLargeText && styles.half} onPress={() => void open('log-in')} />
          <Button
            title={t('have_code')}
            isDisabled={start.isPending}
            style={!isLargeText && styles.half}
            onPress={() => void open('start-with-code')}
          />
        </View>
      </View>
    </ScrollView>
  );
}

const useStyles = createStyles((colors) => ({
  screen: { flex: 1, backgroundColor: colors.page },
  content: { flexGrow: 1, gap: 32, paddingHorizontal: MARGIN },
  brand: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    opacity: 1,
    transitionProperty: 'opacity',
    transitionDuration: 200,
  },
  covered: { opacity: 0 },
  // The only place with letters this large.
  name: { ...type.title, fontSize: 44, lineHeight: 50, letterSpacing: -1, paddingTop: 12 },
  words: { paddingTop: 4, textAlign: 'center' },
  ways: { gap: 8 },
  others: { flexDirection: 'row', gap: 8 },
  stacked: { flexDirection: 'column' },
  half: { flex: 1 },
}));
