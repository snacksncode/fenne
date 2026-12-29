/// <reference types="jest" />
import { QueryClient, QueryObserver } from '@tanstack/react-query';
import { fetchAgain, invalidate, keys, refresh, refreshFirst, stopFetching } from './keys';

const client = new QueryClient({ defaultOptions: { queries: { gcTime: Infinity, staleTime: Infinity, retry: false } } });
/** Requests that wait for an answer, the oldest first. */
let requests: ((data: string) => void)[] = [];
const answer = async (data: string) => {
  requests.shift()!(data);
  await tick();
};
const tick = () => new Promise((resolve) => setTimeout(resolve));
const list = () => client.getQueryData(keys.list);

let close: () => void;
beforeEach(() => {
  requests = [];
  const queryFn = () => new Promise<string>((resolve) => requests.push(resolve));
  close = new QueryObserver(client, { queryKey: keys.list, queryFn }).subscribe(() => {});
});
afterEach(() => {
  close();
  client.clear();
});

it('ends a change only with fresh data, also when the server announces the same change meanwhile', async () => {
  await answer('old');
  let seen: unknown;
  const change = refresh(client, 'list').then(() => { seen = list(); });
  await tick();
  void invalidate(client, ['list']);
  await tick();
  expect(seen).toBeUndefined();
  requests.shift();
  await answer('new');
  await change;
  expect(seen).toBe('new');
});

it('does not keep the answer of a first fetch from before the change', async () => {
  await tick();
  void invalidate(client, ['list']);
  await tick();
  await answer('old');
  expect(list()).toBeUndefined();
  await answer('new');
  expect(list()).toBe('new');
});

it('fetches again what was being fetched when its screen closed', async () => {
  await answer('old');
  void invalidate(client, ['list']);
  await tick();
  close();
  void invalidate(client, ['list']);
  await tick();
  await answer('from before the second change');
  expect(client.getQueryState(keys.list)!.isInvalidated).toBe(true);
});

it('waits for fresh data also when a saved change has stopped its fetch', async () => {
  await answer('old');
  let seen: unknown;
  const change = refreshFirst(client, 'list').then(() => { seen = list(); });
  await tick();
  stopFetching(client, 'list');
  await tick();
  expect([seen, list()]).toEqual([undefined, 'old']);
  await answer('stopped');
  await answer('new');
  await change;
  expect(seen).toBe('new');
});

it('fetches everything again when it is asked to, and says why something is still old', async () => {
  await answer('old');
  const pull = fetchAgain(client);
  await tick();
  await answer('new');
  expect(await pull).toBeUndefined();
  expect(list()).toBe('new');

  close();
  close = new QueryObserver(client, { queryKey: keys.list, queryFn: () => Promise.reject(new Error('down')) }).subscribe(() => {});
  expect(await fetchAgain(client)).toEqual(new Error('down'));
  expect(list()).toBe('new');
});
