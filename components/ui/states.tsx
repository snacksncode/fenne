import type { UseQueryResult } from '@tanstack/react-query';
import { CloudOff, TriangleAlert, type LucideIcon } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { ActivityIndicator, View } from 'react-native';
import { Button } from '@/components/ui/button';
import { Icon } from '@/components/ui/icon';
import { Text } from '@/components/ui/text';
import { createStyles, useColors } from '@/hooks/use-styles';
import { errorMessage } from '@/i18n/error-messages';

type EmptyProps = {
  icon: LucideIcon;
  text: string;
  /** Usually the first step, e.g. "Dodaj przepis". */
  action?: { label: string; onPress: () => void };
};

/** Nothing here yet, or nothing fits. */
export function Empty({ icon, text, action }: EmptyProps) {
  const styles = useStyles();
  return (
    <View style={styles.container}>
      <Icon of={icon} size={44} color="outline" strokeWidth={1.8} />
      <Text color="textMuted" style={styles.text}>
        {text}
      </Text>
      {action && <Button variant="secondary" title={action.label} onPress={action.onPress} />}
    </View>
  );
}

/** For a query without data: loading, no connection or an error. Trying again never signs anybody out. */
export function Pending({ query }: { query: Pick<UseQueryResult, 'error' | 'fetchStatus' | 'refetch'> }) {
  const { t } = useTranslation(['common', 'errors']);
  const styles = useStyles();
  const colors = useColors();
  const retry = { label: t('try_again'), onPress: () => void query.refetch() };

  if (query.fetchStatus === 'paused') return <Empty icon={CloudOff} text={t('errors:offline')} action={retry} />;
  if (query.error && query.fetchStatus === 'idle') {
    return <Empty icon={TriangleAlert} text={errorMessage(query.error, t)} action={retry} />;
  }
  return (
    <View style={styles.container}>
      <ActivityIndicator size="large" color={colors.outline} accessibilityLabel={t('loading')} />
    </View>
  );
}

const useStyles = createStyles(() => ({
  container: { alignItems: 'center', gap: 20, paddingVertical: 70, paddingHorizontal: 30 },
  text: { textAlign: 'center', fontSize: 18, lineHeight: 24 },
}));
