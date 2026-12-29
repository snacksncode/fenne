import type { TFunction } from 'i18next';
import { ApiError } from '@/lib/errors';

export type AnyT = TFunction<any, any>;

const say = (t: AnyT, ...keys: string[]) => (t as unknown as (keys: string[]) => string)(keys);

function describe(field: string, code: string, t: AnyT) {
  const name = field.split('.').findLast((part) => !/^\d+$/.test(part));
  return say(t, `errors:fields.${name}.${code}`, `errors:${code}`, 'errors:invalid');
}

export const offlineMessage = (t: AnyT) => say(t, 'errors:offline');

export function errorMessage(error: unknown, t: AnyT) {
  if (!(error instanceof ApiError)) return offlineMessage(t);
  const [message] = Object.values(errorMessages(error, t));
  return error.status >= 500 || !message ? say(t, 'errors:server') : message;
}

export const errorMessages = ({ errors }: ApiError, t: AnyT) =>
  Object.fromEntries(Object.entries(errors).map(([field, [code]]) => [field, describe(field, code, t)]));

export function failureReason(error: Error, isOnline: boolean, t: AnyT) {
  if (error instanceof ApiError) return errorMessage(error, t);
  return say(t, isOnline ? 'errors:unreachable' : 'errors:no_internet');
}

export const errorNumber = (error: Error) =>
  error instanceof ApiError ? error.requestId?.slice(0, 8) || String(error.status) : null;
