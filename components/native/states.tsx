import type { UseQueryResult } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { ActivityIndicator, Image, useWindowDimensions, View } from 'react-native';
import { Button } from '@/components/native/button';
import { SystemIcon, type IconName } from '@/components/native/system-icon';
import { Text } from '@/components/native/text';
import { createStyles } from '@/hooks/use-styles';
import { errorMessage } from '@/i18n/error-messages';

type EmptyProps = {
  /** Without it the fox is there: only where there is really nothing yet, or where everything is done. */
  symbol?: IconName;
  text: string;
  /** Never what the plus of the page already does. */
  action?: { label: string; onPress: () => void };
  /** After a list, so right under it instead of in the middle of the free space. */
  isAfterList?: boolean;
};

/** Nothing here yet, or nothing fits. */
export function Empty({ symbol, text, action, isAfterList }: EmptyProps) {
  const styles = useStyles();
  const { height } = useWindowDimensions();
  return (
    <View style={[styles.container, { paddingTop: height * (isAfterList ? 0.13 : symbol ? 0.18 : action ? 0.2 : 0.23) }]}>
      {symbol ? <SystemIcon of={symbol} size={40} color="labelFaint" /> : <Fox />}
      <Text variant="title2" style={styles.text}>
        {text}
      </Text>
      {action && <Button title={action.label} onPress={action.onPress} />}
    </View>
  );
}

/** The fox from the logo. Only at the start, on an empty screen and at the end of the shopping. */
export const Fox = ({ width = 148 }: { width?: number }) => (
  <Image
    source={require('@/assets/images/fox.png')}
    accessibilityIgnoresInvertColors
    style={{ width, height: (width * 638) / 738, marginBottom: 8 }}
  />
);

/** For a query without data: loading, no connection or an error. Trying again never signs anybody out. */
export function Pending({ query }: { query: Pick<UseQueryResult, 'error' | 'fetchStatus' | 'refetch'> }) {
  const { t } = useTranslation(['common', 'errors']);
  const styles = useStyles();
  const retry = { label: t('try_again'), onPress: () => void query.refetch() };

  if (query.fetchStatus === 'paused') return <Empty symbol="offline" text={t('offline')} action={retry} />;
  if (query.error && query.fetchStatus === 'idle') {
    return <Empty symbol="warning" text={errorMessage(query.error, t)} action={retry} />;
  }
  return (
    <View style={styles.container}>
      <ActivityIndicator accessibilityLabel={t('loading')} />
    </View>
  );
}

const useStyles = createStyles(() => ({
  container: { alignItems: 'center', gap: 16, paddingVertical: 90, paddingHorizontal: 40 },
  text: { textAlign: 'center' },
}));
