import { nanoid } from 'nanoid/non-secure';
import { api } from '@/lib/api';

const unanswered = new Map<string, object>();

/**
 * Sends a new record with a `request_id`. When the answer was lost, sending the same content again uses the same id, so
 * the server returns the record it already has instead of making another one. `stamp`, such as the time, also stays as it
 * was sent first.
 */
export async function createOnce<T>(path: string, record: object, stamp?: object) {
  const content = path + JSON.stringify(record);
  const body = unanswered.get(content) ?? { ...record, ...stamp, request_id: nanoid() };
  unanswered.set(content, body);
  const created = await api.post<T>(path, body);
  unanswered.delete(content);
  return created;
}
