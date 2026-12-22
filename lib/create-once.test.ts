/// <reference types="jest" />
import { api } from './api';
import { createOnce } from './create-once';

jest.mock('./api', () => ({ api: { post: jest.fn() } }));
const post = jest.mocked(api.post);
const ids = () => post.mock.calls.map(([, body]) => (body as { request_id: string }).request_id);

beforeEach(() => post.mockReset());

it('repeats the id only for the same content without an answer', async () => {
  post.mockRejectedValueOnce(new TypeError('Network request failed')).mockResolvedValue({ id: 1 });
  await expect(createOnce('/meals', { title: 'Pizza' })).rejects.toThrow();
  await createOnce('/meals', { title: 'Zupa' });
  expect(await createOnce('/meals', { title: 'Pizza' })).toEqual({ id: 1 });
  await createOnce('/meals', { title: 'Pizza' });

  const [lost, other, again, next] = ids();
  expect(again).toBe(lost);
  expect(new Set([lost, other, next]).size).toBe(3);
});

it('sends the same id and time until an answer, also when asked twice at once', async () => {
  post.mockRejectedValueOnce(new TypeError('Network request failed')).mockResolvedValue({ id: 1 });
  await expect(createOnce('/home/1/actions', { amount: 1 }, { at: '10:00' })).rejects.toThrow();
  await Promise.all([
    createOnce('/home/1/actions', { amount: 1 }, { at: '10:05' }),
    createOnce('/home/1/actions', { amount: 1 }, { at: '10:05' }),
  ]);
  const [lost, ...again] = post.mock.calls.map(([, body]) => body);
  expect(lost).toMatchObject({ amount: 1, at: '10:00' });
  expect(again).toEqual([lost, lost]);
});
