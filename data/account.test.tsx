import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useEffect } from 'react';
import { act, create, type ReactTestRenderer } from 'react-test-renderer';
import { keys } from '@/data/keys';
import { api } from '@/lib/api';
import { removePushToken } from '@/lib/notifications';
import { signOut } from '@/lib/session';
import { useLogOut, useStart, useUpdateMe } from './account';

const mockSetSessionToken = jest.fn();
jest.mock('react-i18next', () => ({ useTranslation: () => ({ i18n: { language: 'pl' } }) }));
jest.mock('@/hooks/use-session', () => ({ useSession: () => ({ token: null }) }));
jest.mock('@/lib/api', () => ({ api: { post: jest.fn(), patch: jest.fn(async () => ({})) }, apiFor: jest.fn() }));
jest.mock('@/lib/notifications', () => ({ removePushToken: jest.fn() }));
jest.mock('@/lib/session', () => ({ signOut: jest.fn(async () => {}), setSessionToken: (token: string) => mockSetSessionToken(token) }));

const post = jest.mocked(api.post);
const never = () => new Promise<never>(() => {});
const client = new QueryClient({ defaultOptions: { mutations: { networkMode: 'always', gcTime: Infinity } } });
let account: { logOut: ReturnType<typeof useLogOut>; start: ReturnType<typeof useStart>; update: ReturnType<typeof useUpdateMe> };
let screen: ReactTestRenderer;
function Screen() {
  const logOut = useLogOut();
  const start = useStart();
  const update = useUpdateMe();
  useEffect(() => { account = { logOut, start, update }; });
  return null;
}

beforeEach(() => {
  jest.useFakeTimers();
  jest.clearAllMocks();
  post.mockReset().mockResolvedValue(null);
  jest.mocked(removePushToken).mockReset().mockResolvedValue(undefined);
  act(() => { screen = create(<QueryClientProvider client={client}><Screen /></QueryClientProvider>); });
});
afterEach(() => {
  act(() => screen.unmount());
  jest.useRealTimers();
});

const logOut = async (ms: number) => {
  act(() => account.logOut.mutate());
  await act(() => jest.advanceTimersByTimeAsync(ms));
};

test('logging out tells the server first, while it still knows whose phone it is', async () => {
  await logOut(0);
  const [push, logout, end] = [removePushToken, api.post, signOut].map((step) => jest.mocked(step).mock.invocationCallOrder[0]);
  expect(push).toBeLessThan(logout);
  expect(logout).toBeLessThan(end);
  expect(post).toHaveBeenCalledWith('/logout');
});

test('a server that does not answer holds the person for a few seconds only', async () => {
  jest.mocked(removePushToken).mockReturnValue(never());
  post.mockReturnValue(never());
  await logOut(5000);
  expect(post).toHaveBeenCalledWith('/logout');
  expect(signOut).toHaveBeenCalledTimes(1);
});

test('failures do not stop logging out', async () => {
  jest.mocked(removePushToken).mockRejectedValue(new Error('Locked'));
  post.mockRejectedValue(new TypeError('Network request failed'));
  await logOut(0);
  expect(signOut).toHaveBeenCalledTimes(1);
});

test('starting again after a lost answer is the same request', async () => {
  post.mockRejectedValueOnce(new TypeError('Network request failed')).mockResolvedValue({ session_token: 'token' });
  await act(async () => void (await account.start.mutateAsync({ name: 'Ja' }).catch(() => {})));
  await act(async () => void (await account.start.mutateAsync({ name: 'Ja' })));
  const [lost, again] = post.mock.calls.map(([, body]) => body as { request_id: string });
  expect(lost).toMatchObject({ name: 'Ja', language: 'pl', request_id: expect.any(String) });
  expect(again).toEqual(lost);
  expect(mockSetSessionToken).toHaveBeenCalledWith('token');
});

test('another language reads again everything that names products', async () => {
  const named = [keys.products, keys.recipes, keys.home, keys.list, keys.shoppingPreview(null)];
  const isOld = () => named.map((queryKey) => client.getQueryState(queryKey)?.isInvalidated);
  named.forEach((queryKey) => client.setQueryData(queryKey, []));
  await act(async () => void (await account.update.mutateAsync({ reminder_time: '18:00' })));
  expect(isOld().slice(0, 4)).toEqual([false, false, false, false]);

  await act(async () => void (await account.update.mutateAsync({ language: 'en' })));
  expect(isOld()).toEqual([true, true, true, true, true]);
});
