import * as Clipboard from 'expo-clipboard';
import type { UseQueryResult } from '@tanstack/react-query';
import { useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';
import { Button } from '@/components/native/button';
import { EmptyTile } from '@/components/native/empty-tile';
import { Spinner } from '@/components/native/spinner';
import { Text } from '@/components/native/text';
import { Touch } from '@/components/native/touch';
import { MARGIN } from '@/constants/design';
import { useIsOnline } from '@/hooks/use-is-online';
import { useLastError } from '@/hooks/use-last-error';
import { errorNumber, failureReason } from '@/i18n/error-messages';
import { ApiError } from '@/lib/errors';
import { haptics } from '@/lib/haptics';

type PendingProps = {
  query: Pick<UseQueryResult, 'error' | 'fetchStatus' | 'refetch'> & { errorUpdateCount?: number };
  /** A whole sentence for when it fails: "Nie udało się wczytać przepisów." */
  what?: string;
  /** Rows as in what is being fetched. */
  skeleton?: ReactNode;
  /** For one part of a screen, while the rest works. */
  isSmall?: boolean;
};

/** For a query without data, in the place of that data only. */
export function Pending({ query, what, skeleton, isSmall }: PendingProps) {
  const { t } = useTranslation('common');
  const last = useLastError(query.error);
  const isPaused = query.fetchStatus === 'paused';
  const failure = (query.errorUpdateCount === 0 ? null : last) ?? (isPaused ? NO_CONNECTION : null);

  if (failure) {
    return (
      <Failed isSmall={isSmall} error={failure} what={what ?? t('not_loaded')} onRetry={() => query.refetch()} />
    );
  }
  return (
    skeleton ?? (
      <View style={styles.container}>
        <Spinner accessibilityLabel={t('loading')} />
      </View>
    )
  );
}

type FailedProps = {
  error: Error;
  /** A whole sentence: "Nie udało się wczytać przepisów." */
  what: string;
  /** With a promise the button waits until it ends. Trying again never signs anybody out. */
  onRetry: () => unknown;
  /** In the place of one part of a screen, while the rest works. */
  isSmall?: boolean;
};

/** What has failed, whose fault it is and another try. When that fails too, also the number to give to us. */
export function Failed({ error, what, onRetry, isSmall }: FailedProps) {
  const { t } = useTranslation(['common', 'errors']);
  const isOnline = useIsOnline();
  const [tries, setTries] = useState(0);
  const [isTrying, setIsTrying] = useState(false);
  const isOffline = !isOnline && !(error instanceof ApiError);
  const number = tries > 0 && !isTrying && !isOffline && errorNumber(error);
  const retry = async () => {
    setIsTrying(true);
    try {
      await onRetry();
    } catch {
      // The new error comes from above.
    }
    setIsTrying(false);
    setTries((count) => count + 1);
  };
  return (
    <View
      accessibilityLiveRegion="polite"
      style={isSmall ? styles.small : styles.container}
    >
      <EmptyTile symbol={isOffline ? 'offline' : 'warning'} size={isSmall ? 48 : undefined} />
      <View style={styles.words}>
        <Text variant={isSmall ? 'headline' : 'title2'} style={styles.text}>
          {what}
        </Text>
        <Text variant={isSmall ? 'subheadline' : 'body'} color="onSurfaceMuted" style={styles.text}>
          {failureReason(error, isOnline, t)}
        </Text>
      </View>
      {/* Without a connection the query waits for it by itself, so the button must not. */}
      <Button title={t('try_again')} isLoading={isTrying && isOnline} onPress={() => void retry()} />
      {number && <ErrorNumber>{number}</ErrorNumber>}
    </View>
  );
}

/** Small, for the one who will look for the cause. A touch copies it. */
function ErrorNumber({ children }: { children: string }) {
  const { t } = useTranslation('common');
  const [isCopied, setIsCopied] = useState(false);
  return (
    <Touch
      accessibilityLabel={`${t('error_number', { number: children })}, ${t('copy')}`}
      onPress={() => {
        haptics.tap();
        void Clipboard.setStringAsync(children);
        setIsCopied(true);
      }}
      style={styles.number}
    >
      <Text variant="footnote" color="onSurfaceMuted">
        {t('error_number', { number: children })}
      </Text>
      <Text variant="footnote" accessibilityLiveRegion="polite">
        {t(isCopied ? 'copied' : 'copy')}
      </Text>
    </Touch>
  );
}

const NO_CONNECTION = new Error('No connection');
const styles = StyleSheet.create({
  container: { flexGrow: 1, alignItems: 'center', justifyContent: 'center', gap: 16, paddingVertical: 24, paddingHorizontal: 40 },
  small: { alignItems: 'center', gap: 12, paddingVertical: 24, paddingHorizontal: MARGIN },
  words: { alignItems: 'center', gap: 6 },
  text: { textAlign: 'center' },
  number: { minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: 6 },
});
