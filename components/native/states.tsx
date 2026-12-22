import type { UseQueryResult } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { ActivityIndicator, View } from 'react-native';
import { Button } from '@/components/native/button';
import { SystemIcon, type IconName } from '@/components/native/system-icon';
import { Text } from '@/components/native/text';
import { createStyles } from '@/hooks/use-styles';
import { errorMessage } from '@/i18n/error-messages';

type EmptyProps = {
  symbol: IconName;
  text: string;
  /** Usually the first step. */
  action?: { label: string; onPress: () => void };
};

/** Nothing here yet, or nothing fits. */
export function Empty({ symbol, text, action }: EmptyProps) {
  const styles = useStyles();
  return (
    <View style={styles.container}>
      <SystemIcon of={symbol} size={40} color="labelFaint" />
      <Text variant="title2" style={styles.text}>
        {text}
      </Text>
      {action && <Button title={action.label} onPress={action.onPress} />}
    </View>
  );
}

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
