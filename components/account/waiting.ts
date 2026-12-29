import type { UseQueryResult } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { useDelayed } from '@/hooks/use-delayed';

type Query = Pick<UseQueryResult, 'data' | 'errorUpdateCount' | 'fetchStatus' | 'refetch'>;

export const hasFailed = ({ data, errorUpdateCount, fetchStatus }: Query) =>
  data === undefined && (errorUpdateCount > 0 || fetchStatus === 'paused');

export function useWaitingRow(query: Query): { isBusy?: boolean; detail?: string; onPress?: () => void } {
  const { t } = useTranslation('account');
  const isFetching = query.data === undefined && query.fetchStatus === 'fetching';
  const isBusy = useDelayed(isFetching);
  if (query.data !== undefined || isFetching) return { isBusy };
  return hasFailed(query) ? { detail: t('touch_to_retry'), onPress: () => void query.refetch() } : {};
}
