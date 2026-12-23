import type { UseQueryResult } from '@tanstack/react-query';
import type { ComponentProps } from 'react';
import { useTranslation } from 'react-i18next';
import { ActivityIndicator } from 'react-native';
import { Row } from '@/components/native/row';
import { useDelayed } from '@/hooks/use-delayed';

type Props = ComponentProps<typeof Row> & { isBusy?: boolean };

/** A row that waits for the server, for its value or for what it has just been asked to do. Until then it ignores touches. */
export const BusyRow = ({ isBusy, ...row }: Props) =>
  isBusy ? <Row {...row} isLink={false} onPress={undefined} trailing={<ActivityIndicator />} /> : <Row {...row} />;

type Query = Pick<UseQueryResult, 'data' | 'errorUpdateCount' | 'fetchStatus' | 'refetch'>;

/** Also during another try, so that the error stays until there is something better to show. */
export const hasFailed = ({ data, errorUpdateCount, fetchStatus }: Query) =>
  data === undefined && (errorUpdateCount > 0 || fetchStatus === 'paused');

/** For a row that is useless without `query`: waits with it, and after a failure a touch tries again. */
export function useWaitingRow(query: Query): Pick<Props, 'isBusy' | 'detail' | 'onPress'> {
  const { t } = useTranslation('account');
  const isFetching = query.data === undefined && query.fetchStatus === 'fetching';
  const isBusy = useDelayed(isFetching);
  if (query.data !== undefined || isFetching) return { isBusy };
  return hasFailed(query) ? { detail: t('touch_to_retry'), onPress: () => void query.refetch() } : {};
}
