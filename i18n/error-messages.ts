import type { TFunction } from 'i18next';
import { ApiError } from '@/lib/errors';

/** Works with any namespace, because every key below names its own. */
export type AnyT = TFunction<any, any>;

/** The first text that exists. Codes come from the server, so they cannot be checked while compiling. */
const say = (t: AnyT, ...keys: string[]) => (t as unknown as (keys: string[]) => string)(keys);

function describe(field: string, code: string, t: AnyT) {
  // "ingredients.0.quantity" is about "quantity".
  const name = field.split('.').findLast((part) => !/^\d+$/.test(part));
  return say(t, `errors:fields.${name}.${code}`, `errors:${code}`, 'errors:invalid');
}

export const offlineMessage = (t: AnyT) => say(t, 'errors:offline');

/** One sentence about anything that went wrong. */
export function errorMessage(error: Error, t: AnyT) {
  if (!(error instanceof ApiError)) return offlineMessage(t);
  const [message] = Object.values(errorMessages(error, t));
  return error.status >= 500 || !message ? say(t, 'errors:server') : message;
}

/** For forms: a sentence for every field, with `base` for the whole form. */
export const errorMessages = ({ errors }: ApiError, t: AnyT) =>
  Object.fromEntries(Object.entries(errors).map(([field, [code]]) => [field, describe(field, code, t)]));

/** Whose fault it is that nothing came: the connection, us, or it cannot be told. */
export function failureReason(error: Error, isOnline: boolean, t: AnyT) {
  if (error instanceof ApiError) return errorMessage(error, t);
  return say(t, isOnline ? 'errors:unreachable' : 'errors:no_internet');
}

/** Finds the request in the logs of the server. Nothing when the server has not answered. */
export function errorNumber(error: Error) {
  if (!(error instanceof ApiError)) return null;
  const { status, requestId } = error as ApiError & { requestId?: string | null };
  return [status, requestId?.slice(0, 8)].filter(Boolean).join('-');
}
