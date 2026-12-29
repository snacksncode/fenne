/// <reference types="jest" />
import { QueryClient } from '@tanstack/react-query';
import { changeLanguage, t } from 'i18next';
import { catalogQuery } from '@/data/products';
import pl from '@/i18n/pl';
import { errorMessage, errorNumber } from '@/i18n/error-messages';
import '@/i18n';
import { api, PHONE_ID, request } from './api';
import { APP_VERSION, getIsOutdated } from './app-version';
import { ApiError, isFinalError, SessionChangedError } from './errors';
import { expireSession } from './session';

jest.mock('./session', () => ({
  hydrateSession: jest.fn(),
  getSession: jest.fn(() => ({ token: 'token', revision: 1 })),
  expireSession: jest.fn(async () => {}),
}));

const answer = (status: number, body: string | null, etag: string | null = null) =>
  ({ status, ok: status < 300, json: async () => JSON.parse(body ?? ''), headers: { get: () => etag } }) as unknown as Response;
const respond = (...answers: Response[]) => {
  globalThis.fetch = jest.fn();
  answers.forEach((item) => jest.mocked(fetch).mockResolvedValueOnce(item));
};
const failure = (promise: Promise<unknown>) => promise.then(() => null, (error) => error);

it('sends JSON with the token and gives the data', async () => {
  respond(answer(200, '{"status":"success","data":{"id":1}}'));
  expect(await api.patch('/me', { name: 'Ola' })).toEqual({ id: 1 });
  expect(fetch).toHaveBeenCalledWith('http://127.0.0.1:4000/api/me', expect.objectContaining({
    method: 'PATCH', body: '{"name":"Ola"}', headers: { 'X-Client-Id': PHONE_ID, 'X-App-Version': APP_VERSION, Authorization: 'Bearer token', 'Content-Type': 'application/json' },
  }));
});

it('tells about every part of an answer as it comes, wherever it was cut', async () => {
  const parts = ['{"progress":{"na', 'me":"Żurek"}}\n{"progress":{"text":true}}\n{"status":"succ', 'ess","data":{"id":1}}\n'];
  const read = jest.fn(async () => ({ done: !parts.length, value: new TextEncoder().encode(parts.shift()) }));
  respond({ ...answer(200, null), body: { getReader: () => ({ read }) } } as never);
  const progress: object[] = [];
  const { data } = await request('POST', '/recipe_drafts', { body: new FormData(), onProgress: (part) => progress.push(part) });
  expect(progress).toEqual([{ name: 'Żurek' }, { text: true }]);
  expect(data).toEqual({ id: 1 });

  // Cut before the end.
  respond({ ...answer(200, null), body: { getReader: () => ({ read }) } } as never);
  expect(await failure(request('POST', '/recipe_drafts', { onProgress: () => {} }))).toEqual(new Error('Unreadable answer'));
});

it('ends a request that nobody waits for any more', async () => {
  globalThis.fetch = jest.fn((_url, options) => new Promise((_, reject) => options!.signal!.addEventListener('abort', () => reject(new Error('Aborted'))))) as never;
  const superseded = new AbortController();
  const request = failure(api.get('/products', superseded.signal));
  await Promise.resolve();
  superseded.abort();
  expect(await request).toEqual(new Error('Aborted'));
});

it('lets the phone describe an upload', async () => {
  respond(answer(200, '{"status":"success","data":null}'));
  await api.put('/recipes/1/photo', new FormData());
  expect(jest.mocked(fetch).mock.calls[0][1]?.headers).toEqual({ 'X-Client-Id': PHONE_ID, 'X-App-Version': APP_VERSION, Authorization: 'Bearer token' });
});

it('tells refusals from errors that may pass', async () => {
  respond(
    answer(422, '{"status":"error","errors":{"name":["taken"]}}'),
    answer(502, '<html>Bad gateway</html>'),
    answer(200, '<html>Hotel sign-in</html>')
  );
  const refusal = await failure(api.get('/me'));
  expect(refusal).toMatchObject({ status: 422, errors: { name: ['taken'] } });
  const gateway = await failure(api.get('/me'));
  expect(gateway).toBeInstanceOf(ApiError);
  const hotel = await failure(api.get('/me'));
  expect([refusal, gateway, hotel].map(isFinalError)).toEqual([true, false, false]);
});

it('ends the session after a 401', async () => {
  respond(answer(401, '{"status":"error","errors":{"base":["unauthorized"]}}'));
  expect(await failure(api.get('/me'))).toBeInstanceOf(SessionChangedError);
  expect(expireSession).toHaveBeenCalledWith('token');
});

it.each([
  ['a page', '<html>Hotel sign-in</html>'],
  ['its own JSON', '{"error":"login required"}'],
])('stays signed in when a 401 comes from somebody else with %s', async (_name, body) => {
  jest.mocked(expireSession).mockClear();
  respond(answer(401, body));
  const error = await failure(api.get('/me'));
  expect(expireSession).not.toHaveBeenCalled();
  expect(error).not.toBeInstanceOf(ApiError);
  // A waiting change is sent again later.
  expect(isFinalError(error)).toBe(false);
});

it.each([400, 403, 404, 407, 429])('takes a %s from somebody else for a lost connection', async (status) => {
  respond(answer(status, '<html>Hotel sign-in</html>'), answer(status, '{"status":"error","errors":{"base":["not_found"]}}'));
  const strange = await failure(api.get('/me'));
  expect(strange).not.toBeInstanceOf(ApiError);
  expect(isFinalError(strange)).toBe(false);
  expect(await failure(api.get('/me'))).toMatchObject({ status, errors: { base: ['not_found'] } });
});

it('says that a photo is too large also when our server has not seen it', async () => {
  respond(answer(413, '<html>Request Entity Too Large</html>'));
  await changeLanguage('pl');
  const error = await failure(api.put('/recipes/1/photo', new FormData()));
  expect(isFinalError(error)).toBe(true);
  expect(errorMessage(error, t)).toBe(pl.errors.fields.photo.too_large);
});

it('keeps the catalogue when the server has the same one', async () => {
  const client = new QueryClient();
  respond(answer(200, '{"status":"success","data":{"wersja":1}}', 'W/"a"'), answer(304, null));
  await client.fetchQuery(catalogQuery);
  expect(await client.fetchQuery({ ...catalogQuery, staleTime: 0 })).toEqual({ wersja: 1, etag: 'W/"a"' });
  expect(jest.mocked(fetch).mock.calls[1][1]?.headers).toMatchObject({ 'If-None-Match': 'W/"a"' });
  client.clear();
});

it('keeps the number of a failed request', async () => {
  const failed = (requestId: string | null) => ({
    ...answer(500, '{"status":"error"}'),
    headers: { get: (name: string) => (name === 'x-request-id' ? requestId : null) },
  }) as unknown as Response;
  respond(failed('ab12cd34-ffff-0000'), failed(null));
  expect(errorNumber(await failure(api.get('/me')))).toBe('ab12cd34');
  expect(errorNumber(await failure(api.get('/me')))).toBe('500');
});

it('asks to update when the server refuses this version, keeps the session and the waiting changes, and comes back', async () => {
  jest.mocked(expireSession).mockClear();
  const refused = '{"status":"error","errors":{"base":["update_required"]}}';
  respond(answer(426, '<html>Somebody else</html>'), answer(426, refused), answer(200, '<html>Hotel sign-in</html>'), answer(200, '{"status":"success","data":null}'));
  const ask = async () => {
    const error = await failure(api.get('/me'));
    return { isOutdated: getIsOutdated(), isFinal: isFinalError(error) };
  };
  expect(await ask()).toEqual({ isOutdated: false, isFinal: false });
  expect(await ask()).toEqual({ isOutdated: true, isFinal: false });
  expect((await ask()).isOutdated).toBe(true);
  expect((await ask()).isOutdated).toBe(false);
  expect(expireSession).not.toHaveBeenCalled();
});
