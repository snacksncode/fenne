import { onlineManager } from '@tanstack/react-query';
import { isEmptyish } from 'remeda';
import { type AnyT, errorMessages, failureReason } from '@/i18n/error-messages';
import { ApiError } from '@/lib/errors';

export type Refusal = {
  text: string;
  /** By the names that the server uses. */
  fields: Record<string, string>;
  /** There was no answer, so it is over as soon as the connection is back. */
  isUnreached?: boolean;
};

/** Why something was not sent or not accepted. `text` is all of it, and `fields` the parts about one field. */
export function explain(error: Error, t: AnyT): Refusal {
  if (!(error instanceof ApiError) || error.status >= 500 || isEmptyish(error.errors))
    return { text: failureReason(error, onlineManager.isOnline(), t), fields: {}, isUnreached: !(error instanceof ApiError) };
  const fields = errorMessages(error, t);
  return { text: Object.values(fields).join(' '), fields };
}
