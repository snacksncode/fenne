import type { UseQueryResult } from '@tanstack/react-query';
import { use, useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { ActivityIndicator, Clipboard, Image, useWindowDimensions, View } from 'react-native';
import { Button } from '@/components/native/button';
import { TitleHeightContext } from '@/components/native/lines';
import { DoneTile, EmptyTile } from '@/components/native/empty-tile';
import type { IconName } from '@/components/native/system-icon';
import { Text } from '@/components/native/text';
import { Touch } from '@/components/native/touch';
import { MARGIN } from '@/constants/design';
import { useDelayed } from '@/hooks/use-delayed';
import { useIsOnline } from '@/hooks/use-is-online';
import { createStyles } from '@/hooks/use-styles';
import { errorNumber, failureReason } from '@/i18n/error-messages';
import { ApiError } from '@/lib/errors';
import { haptics } from '@/lib/haptics';

type EmptyProps = {
  /** The one of the screen, e.g. `recipe`, or of its filter. */
  symbol: IconName;
  text: string;
  /** One sentence: what will be here and where it comes from. */
  detail?: string;
  /** Never what the plus of the page already does. */
  action?: { label: string; onPress: () => unknown; isLoading?: boolean };
  /** Everything is bought or already at home. */
  isDone?: boolean;
  /** An empty filter or something that is gone, and not a place that waits for its first thing. */
  isQuiet?: boolean;
  /** After a list, so right under it instead of in the middle of the free space. */
  isAfterList?: boolean;
};

/** Nothing here yet, or nothing fits. */
export function Empty({ symbol, text, detail, action, isDone, isQuiet = symbol === 'search', isAfterList }: EmptyProps) {
  const styles = useStyles();
  const { height } = useWindowDimensions();
  const top = useTop();
  return (
    <View style={[styles.container, { paddingTop: isAfterList ? height * 0.13 : top }]}>
      {isDone ? <DoneTile symbol={symbol} /> : <EmptyTile symbol={symbol} tone={isQuiet ? 'quiet' : 'new'} />}
      <View style={styles.words}>
        <Text variant="title2" style={styles.text}>
          {text}
        </Text>
        {!!detail && (
          <Text color="labelMuted" style={styles.text}>
            {detail}
          </Text>
        )}
      </View>
      {action && <Button title={action.label} isLoading={action.isLoading} onPress={action.onPress} />}
    </View>
  );
}

/** The fox from the logo. Only at the start. */
export const Fox = ({ width = 148 }: { width?: number }) => (
  <Image
    source={require('@/assets/images/fox.png')}
    accessibilityIgnoresInvertColors
    style={{ width, height: (width * 638) / 738, marginBottom: 8 }}
  />
);

type PendingProps = {
  query: Pick<UseQueryResult, 'error' | 'fetchStatus' | 'refetch'> & { errorUpdateCount?: number };
  /** A whole sentence for when it fails: "Nie udało się wczytać przepisów." */
  what?: string;
  /** Rows as in what is being fetched. */
  skeleton?: ReactNode;
  /** For one part of a screen, while the rest works. */
  isSmall?: boolean;
};

/**
 * For a query without data, in the place of that data only. It waits before showing the skeleton. A screen that also
 * wants it to stay long enough not to blink keeps it for as long as its own `useDelayed(!query.data)`.
 */
export function Pending({ query, what, skeleton, isSmall }: PendingProps) {
  const { t } = useTranslation('common');
  const styles = useStyles();
  // The query forgets its error as soon as it tries again, but until that ends the person still sees what has failed.
  const [last, setLast] = useState<Error | null>(null);
  if (query.error && query.error !== last) setLast(query.error);
  const isPaused = query.fetchStatus === 'paused';
  const failure = query.error ?? (query.errorUpdateCount === 0 ? null : last) ?? (isPaused ? NO_CONNECTION : null);
  const isLate = useDelayed(!failure);

  if (failure) {
    return (
      <Failed isSmall={isSmall} error={failure} what={what ?? t('not_loaded')} onRetry={() => query.refetch()} />
    );
  }
  if (!isLate) return null;
  return (
    skeleton ?? (
      <View style={styles.container}>
        <ActivityIndicator accessibilityLabel={t('loading')} />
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
  const styles = useStyles();
  const top = useTop();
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
    } finally {
      setIsTrying(false);
      setTries((count) => count + 1);
    }
  };
  return (
    <View
      accessibilityLiveRegion="polite"
      style={isSmall ? styles.small : [styles.container, { paddingTop: top }]}
    >
      <EmptyTile symbol={isOffline ? 'offline' : 'warning'} tone="quiet" size={isSmall ? 48 : undefined} />
      <View style={styles.words}>
        <Text variant={isSmall ? 'headline' : 'title2'} style={styles.text}>
          {what}
        </Text>
        <Text variant={isSmall ? 'subheadline' : 'body'} color="labelMuted" style={styles.text}>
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
        Clipboard.setString(children);
        setIsCopied(true);
      }}
      style={numberStyle}
    >
      <Text variant="footnote" color="labelMuted">
        {t('error_number', { number: children })}
      </Text>
      <Text variant="footnote" accessibilityLiveRegion="polite">
        {t(isCopied ? 'copied' : 'copy')}
      </Text>
    </Touch>
  );
}

/** The same height on every screen, also under a large title. */
const useTop = () => useWindowDimensions().height * 0.2 - use(TitleHeightContext);

const NO_CONNECTION = new Error('No connection');
const numberStyle = { minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: 6 } as const;
const useStyles = createStyles(() => ({
  container: { alignItems: 'center', gap: 16, paddingVertical: 90, paddingHorizontal: 40 },
  small: { alignItems: 'center', gap: 12, paddingVertical: 24, paddingHorizontal: MARGIN },
  words: { alignItems: 'center', gap: 6 },
  text: { textAlign: 'center' },
}));
