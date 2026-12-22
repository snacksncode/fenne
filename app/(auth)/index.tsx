import { Image } from 'expo-image';
import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import { Button } from '@/components/ui/button';
import { Screen } from '@/components/ui/screen';
import { Text } from '@/components/ui/text';
import { useSession } from '@/contexts/session';
import { useStart } from '@/data/account';
import { createStyles } from '@/hooks/use-styles';
import { hideMessage, showError } from '@/lib/message';
import { useSheets } from '@/lib/sheet-context';

/** Three ways into the app. */
export default function WelcomeScreen() {
  const { t } = useTranslation('account');
  const styles = useStyles();
  const { hasEverLoggedIn } = useSession();
  const { present } = useSheets();
  const start = useStart();

  // "Cofnij" of the last session would have nobody to work for.
  useEffect(hideMessage, []);
  useEffect(() => {
    if (hasEverLoggedIn) void present('log-in');
  }, [hasEverLoggedIn, present]);

  return (
    <Screen
      title="Fenne"
      titleStyle="hidden"
      dock={
        <>
          <Button
            title={t('start')}
            isLoading={start.isPending}
            onPress={() =>
              start.mutate(
                { name: t('default_name') },
                { onError: (error) => showError(error, t) }
              )
            }
          />
          <View style={styles.others}>
            <Button variant="secondary" title={t('have_account')} onPress={() => void present('log-in')} style={styles.other} />
            <Button variant="secondary" title={t('have_code')} onPress={() => void present('start-with-code')} style={styles.other} />
          </View>
        </>
      }
    >
      <View style={styles.content}>
        <Image source={require('@/assets/images/icon.png')} style={styles.icon} />
        <Text variant="display" accessibilityRole="header">
          Fenne
        </Text>
        <Text variant="name" color="textMuted" style={styles.about}>
          {t('about_fenne')}
        </Text>
      </View>
    </Screen>
  );
}

const useStyles = createStyles(() => ({
  content: { alignItems: 'center', gap: 10, paddingTop: 80, paddingHorizontal: 40 },
  icon: { width: 128, height: 128, marginBottom: 14, borderRadius: 30, borderCurve: 'continuous' },
  about: { textAlign: 'center' },
  others: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  other: { flexGrow: 1 },
}));
