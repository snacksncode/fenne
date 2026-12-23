import type { UseQueryResult } from '@tanstack/react-query';
import { useState } from 'react';

type Query = Pick<UseQueryResult, 'data' | 'error' | 'errorUpdateCount' | 'fetchStatus'>;

/** Why there is no data, for `Failed`. A query forgets it as soon as it tries again, but a person still has to see it. */
export function useFailure({ data, error, errorUpdateCount, fetchStatus }: Query): Error | null {
  const [last, setLast] = useState<Error | null>(null);
  if (error && error !== last) setLast(error);
  if (data) return null;
  return error ?? (errorUpdateCount ? last : null) ?? (fetchStatus === 'paused' ? NO_CONNECTION : null);
}

const NO_CONNECTION = new Error('No connection');
