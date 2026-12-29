import { nanoid } from 'nanoid/non-secure';
import { APP_VERSION, setIsOutdated } from '@/lib/app-version';
import { ApiError, SessionChangedError } from '@/lib/errors';
import { expireSession, getSession, hydrateSession } from '@/lib/session';

const defaultBaseUrl = __DEV__ ? 'http://127.0.0.1:4000' : 'https://api.fenneplanner.com';
const TIMEOUT = 30_000;
const UPLOAD_TIMEOUT = 120_000;

export const getBaseUrl = () => (process.env.EXPO_PUBLIC_API_URL?.trim() || defaultBaseUrl).replace(/\/+$/, '');

export const PHONE_ID = nanoid();

type Method = 'GET' | 'POST' | 'PATCH' | 'PUT' | 'DELETE';
type Answer<T, M> = { status: number; data: T; meta: M; etag: string | null };

type More = {
  body?: object;
  headers?: Record<string, string>;
  signal?: AbortSignal;
  onProgress?: (progress: any) => void;
};

async function lastLine(response: Response, onProgress: NonNullable<More['onProgress']>) {
  const reader = response.body!.getReader();
  const decoder = new TextDecoder();
  let waiting = '';
  for (;;) {
    const { done, value } = await reader.read();
    if (done) return JSON.parse(waiting);
    const lines = (waiting + decoder.decode(value, { stream: true })).split('\n');
    waiting = lines.pop()!;
    for (const line of lines.filter((one) => one.trim())) {
      const part = JSON.parse(line);
      if (!part.progress) return part;
      onProgress(part.progress);
    }
  }
}

export async function request<T, M = undefined>(method: Method, path: string, { body, headers, signal, onProgress }: More = {}): Promise<Answer<T, M>> {
  await hydrateSession();
  const { token, revision } = getSession();
  const isUpload = body instanceof FormData;

  const abort = new AbortController();
  const stop = () => abort.abort();
  const timer = setTimeout(stop, isUpload ? UPLOAD_TIMEOUT : TIMEOUT);
  if (signal?.aborted) stop();
  signal?.addEventListener('abort', stop);
  try {
    const response = await fetch(`${getBaseUrl()}/api${path}`, {
      method,
      signal: abort.signal,
      headers: {
        'X-Client-Id': PHONE_ID,
        'X-App-Version': APP_VERSION,
        ...(token && { Authorization: `Bearer ${token}` }),
        ...(body && !isUpload && { 'Content-Type': 'application/json' }),
        ...(onProgress && { Accept: 'application/x-ndjson' }),
        ...headers,
      },
      body: isUpload ? body : body && JSON.stringify(body),
    });
    const { status } = response;
    const json = status === 304 ? null : await (onProgress ? lastLine(response, onProgress) : response.json()).catch(() => null);

    if (getSession().revision !== revision) throw new SessionChangedError();
    if (status >= 400 && status < 500 && json?.status !== 'error') {
      if (status === 413) throw new ApiError(status, { photo: ['too_large'] });
      throw new Error('Unreadable answer');
    }
    if (json?.status) setIsOutdated(status === 426);
    if (status === 401 && token) {
      await expireSession(token).catch(console.error);
      throw new SessionChangedError();
    }
    if (status !== 304) {
      if (!response.ok) throw new ApiError(status, json?.errors ?? {}, response.headers.get('x-request-id') ?? undefined);
      if (json?.status !== 'success') throw new Error('Unreadable answer');
    }
    return { status, data: json?.data, meta: json?.meta, etag: response.headers.get('etag') };
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener('abort', stop);
  }
}

const createApi = (headers?: Record<string, string>) => {
  const send =
    (method: Method) =>
    async <T = null>(path: string, body?: object, signal?: AbortSignal): Promise<T> =>
      (await request<T>(method, path, { body, headers, signal })).data;
  return {
    get: <T = null>(path: string, signal?: AbortSignal) => send('GET')<T>(path, undefined, signal),
    post: send('POST'),
    patch: send('PATCH'),
    put: send('PUT'),
    delete: send('DELETE'),
  };
};

export type Api = ReturnType<typeof createApi>;
export const api = createApi();

export const apiFor = (householdId?: number) =>
  createApi(householdId ? { 'X-Household-Id': String(householdId) } : undefined);
