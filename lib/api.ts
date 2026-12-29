import { nanoid } from 'nanoid/non-secure';
import { APP_VERSION, setIsOutdated } from '@/lib/app-version';
import { ApiError, SessionChangedError } from '@/lib/errors';
import { expireSession, getSession, hydrateSession } from '@/lib/session';

const defaultBaseUrl = __DEV__ ? 'http://127.0.0.1:4000' : 'https://api.fenneplanner.com';
const TIMEOUT = 30_000;
const UPLOAD_TIMEOUT = 120_000;

/** EXPO_PUBLIC_API_URL replaces the default server in any build. Expo inlines it when Metro bundles the app. */
export const getBaseUrl = () => (process.env.EXPO_PUBLIC_API_URL?.trim() || defaultBaseUrl).replace(/\/+$/, '');

/** Names this run of the app, so that it can tell its own changes from those of the other phones. */
export const PHONE_ID = nanoid();

type Method = 'GET' | 'POST' | 'PATCH' | 'PUT' | 'DELETE';
type Answer<T, M> = { status: number; data: T; meta: M; etag: string | null };

type More = {
  body?: object;
  headers?: Record<string, string>;
  /** Ends the request when nobody waits for its answer any more. */
  signal?: AbortSignal;
  /** Of an answer that comes in parts, before the whole of it. */
  onProgress?: (progress: any) => void;
};

/** The server writes a line for every part, and the last one is the usual answer. */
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

/** The whole answer, for the few places that need more than its data. After a 304, `data` is missing. */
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
      // Something before our server refuses a large photo, and the same one would be refused again.
      if (status === 413) throw new ApiError(status, { photo: ['too_large'] });
      // The sign-in page of a hotel also answers with a 401 or a 403, and says nothing about us.
      throw new Error('Unreadable answer');
    }
    // Only our server knows whether this version is too old.
    if (json?.status) setIsOutdated(status === 426);
    if (status === 401 && token) {
      await expireSession(token).catch(console.error);
      throw new SessionChangedError();
    }
    if (status !== 304) {
      if (!response.ok) throw new ApiError(status, json?.errors ?? {}, response.headers.get('x-request-id') ?? undefined);
      // Not an answer from our server, e.g. a hotel's sign-in page or a connection lost half way.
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

/** Its requests are refused when the person lives in another household by now. */
export const apiFor = (householdId?: number) =>
  createApi(householdId ? { 'X-Household-Id': String(householdId) } : undefined);
