/// <reference types="jest" />
import { QueryClient } from '@tanstack/react-query';
import { catalogQuery } from '@/data/products';
import { api } from './api';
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
    method: 'PATCH', body: '{"name":"Ola"}', headers: { Authorization: 'Bearer token', 'Content-Type': 'application/json' },
  }));
});

it('lets the phone describe an upload', async () => {
  respond(answer(200, '{"status":"success","data":null}'));
  await api.put('/recipes/1/photo', new FormData());
  expect(jest.mocked(fetch).mock.calls[0][1]?.headers).toEqual({ Authorization: 'Bearer token' });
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

it('keeps the catalogue when the server has the same one', async () => {
  const client = new QueryClient();
  respond(answer(200, '{"status":"success","data":{"wersja":1}}', 'W/"a"'), answer(304, null));
  await client.fetchQuery(catalogQuery);
  expect(await client.fetchQuery({ ...catalogQuery, staleTime: 0 })).toEqual({ wersja: 1, etag: 'W/"a"' });
  expect(jest.mocked(fetch).mock.calls[1][1]?.headers).toMatchObject({ 'If-None-Match': 'W/"a"' });
  client.clear();
});
