import { nanoid } from 'nanoid/non-secure';
import { api } from '@/lib/api';

const RETRY_FOR = 2 * 60_000;
const unanswered = new Map<string, { request_id: string; until: number }>();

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
    remember();
    throw error;
  }
}
