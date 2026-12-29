import { onlineManager } from '@tanstack/react-query';
import { isEmptyish } from 'remeda';
import { type AnyT, errorMessages, failureReason } from '@/i18n/error-messages';
import { ApiError } from '@/lib/errors';

export type Refusal = {
  text: string;
  fields: Record<string, string>;
  isUnreached?: boolean;
};

export function explain(error: Error, t: AnyT): Refusal {
  if (!(error instanceof ApiError) || error.status >= 500 || isEmptyish(error.errors))
    return { text: failureReason(error, onlineManager.isOnline(), t), fields: {}, isUnreached: !(error instanceof ApiError) };
  const fields = errorMessages(error, t);
  return { text: Object.values(fields).join(' '), fields };
}
