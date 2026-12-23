import { ApiError, SessionChangedError } from '@/lib/errors';
import { expireSession, getSession, hydrateSession } from '@/lib/session';

const defaultBaseUrl = __DEV__ ? 'http://127.0.0.1:4000' : 'https://api.fenneplanner.com';
const TIMEOUT = 30_000;
const UPLOAD_TIMEOUT = 120_000;

/** EXPO_PUBLIC_API_URL replaces the default server in any build. Expo inlines it when Metro bundles the app. */
export const getBaseUrl = () => (process.env.EXPO_PUBLIC_API_URL?.trim() || defaultBaseUrl).replace(/\/+$/, '');

type Method = 'GET' | 'POST' | 'PATCH' | 'PUT' | 'DELETE';
type Answer<T, M> = { status: number; data: T; meta: M; etag: string | null };

/** The whole answer, for the few places that need more than its data. After a 304, `data` is missing. */
export async function request<T, M = undefined>(
  method: Method,
  path: string,
  body?: object,
  extraHeaders?: Record<string, string>
): Promise<Answer<T, M>> {
  await hydrateSession();
  const { token, revision } = getSession();
  const isUpload = body instanceof FormData;

  const abort = new AbortController();
  const timer = setTimeout(() => abort.abort(), isUpload ? UPLOAD_TIMEOUT : TIMEOUT);
  try {
    const response = await fetch(`${getBaseUrl()}/api${path}`, {
      method,
      signal: abort.signal,
      headers: {
        ...(token && { Authorization: `Bearer ${token}` }),
        ...(body && !isUpload && { 'Content-Type': 'application/json' }),
        ...extraHeaders,
      },
      body: isUpload ? body : body && JSON.stringify(body),
    });
    const { status } = response;
    const json = status === 304 ? null : await response.json().catch(() => null);

    if (getSession().revision !== revision) throw new SessionChangedError();
    if (status >= 400 && status < 500 && json?.status !== 'error') {
      // Something before our server refuses a large photo, and the same one would be refused again.
      if (status === 413) throw new ApiError(status, { photo: ['too_large'] });
      // The sign-in page of a hotel also answers with a 401 or a 403, and says nothing about us.
      throw new Error('Unreadable answer');
    }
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
  }
}

const send =
  (method: Method, extraHeaders?: Record<string, string>) =>
  async <T = null>(path: string, body?: object): Promise<T> =>
    (await request<T>(method, path, body, extraHeaders)).data;

const createApi = (extraHeaders?: Record<string, string>) => ({
  get: send('GET', extraHeaders),
  post: send('POST', extraHeaders),
  patch: send('PATCH', extraHeaders),
  put: send('PUT', extraHeaders),
  delete: send('DELETE', extraHeaders),
});

export type Api = ReturnType<typeof createApi>;
export const api = createApi();

/** Its requests are refused when the person lives in another household by now. */
export const apiFor = (householdId?: number) =>
  createApi(householdId ? { 'X-Household-Id': String(householdId) } : undefined);
