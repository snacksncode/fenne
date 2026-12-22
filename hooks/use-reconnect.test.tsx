import { onlineManager, QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, create, type ReactTestRenderer } from 'react-test-renderer';
import { useReconnect } from './use-reconnect';

const client = new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: Infinity } } });
const reconnected = jest.fn();

function Screen() {
  useReconnect(reconnected);
  return null;
}

let screen: ReactTestRenderer;
beforeEach(() => {
  reconnected.mockClear();
  act(() => {
    screen = create(<QueryClientProvider client={client}><Screen /></QueryClientProvider>);
  });
});
afterEach(() => act(() => screen.unmount()));

test('runs when the phone is back online', () => {
  onlineManager.setOnline(false);
  expect(reconnected).not.toHaveBeenCalled();
  onlineManager.setOnline(true);
  expect(reconnected).toHaveBeenCalledTimes(1);
});

test('runs when the server answers, but not for a failure or data set by hand', async () => {
  const fetch = (queryFn: () => Promise<string>) => client.fetchQuery({ queryKey: ['list'], queryFn }).catch(() => {});
  await fetch(() => Promise.reject(new Error()));
  client.setQueryData(['list'], 'by hand');
  expect(reconnected).not.toHaveBeenCalled();
  await fetch(() => Promise.resolve('from the server'));
  expect(reconnected).toHaveBeenCalledTimes(1);
});
