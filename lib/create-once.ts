import { nanoid } from 'nanoid/non-secure';
import { api } from '@/lib/api';

/** Later the screen has shown what the server has, so the same content is meant as another record. */
const RETRY_FOR = 2 * 60_000;
const unanswered = new Map<string, { request_id: string; until: number }>();

/**
 * Sends a new record with a `request_id`. When the answer was lost, sending the same content again soon uses the same
 * id, so the server returns the record it already has instead of making another one. `stamp`, such as the time, is not a
 * part of the content: it is always the current one, and the server does not look at it when it has the record.
 */
export async function createOnce<T>(path: string, record: object, stamp?: object) {
  const content = path + JSON.stringify(record);
  const lost = unanswered.get(content);
  const request_id = lost && Date.now() < lost.until ? lost.request_id : nanoid();
  const remember = () => unanswered.set(content, { request_id, until: Date.now() + RETRY_FOR });
  remember();
  try {
    const created = await api.post<T>(path, { ...record, ...stamp, request_id });
    unanswered.delete(content);
    return created;
  } catch (error) {
    // The person can try again only now.
    remember();
    throw error;
  }
}
