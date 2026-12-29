import { onlineManager, useQuery } from '@tanstack/react-query';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { atom, getDefaultStore } from 'jotai';
import { AppState } from 'react-native';
import { act, create, type ReactTestRenderer } from 'react-test-renderer';
import Layout from '@/app/_layout';
import { keys } from '@/data/keys';
import { savedCacheOptions } from '@/lib/saved-cache';
import { queryClient } from '@/query-client';

let mockConnected: () => void;
let mockIsOnline = true;
const mockFetchMe = jest.fn();
const mockFetchList = jest.fn();
const mockFetchEverything = jest.fn();
const mockToday = atom('2026-12-04');

// Read already while the modules load.
jest.mock('expo-secure-store', () => {
  const secure = new Map([['ee3ad6fddfadb72', 'token'], ['session-cache-scope', 'scope']]);
  return {
    getItemAsync: async (key: string) => secure.get(key) ?? null,
    setItemAsync: async (key: string, value: string) => void secure.set(key, value),
    deleteItemAsync: async (key: string) => void secure.delete(key),
  };
});
// Asked for already while the modules load, when the variable has no value yet.
jest.mock('expo-network', () => ({
  addNetworkStateListener: () => ({ remove: () => {} }),
  getNetworkStateAsync: async () => ({ isConnected: mockIsOnline !== false }),
}));
jest.mock('@rails/actioncable', () => ({
  adapters: {},
  createConsumer: () => ({
    subscriptions: { create: (_channel: object, { connected }: { connected: () => void }) => { mockConnected = connected; } },
    disconnect: () => {},
  }),
}));
// `Stack.Protected` decides between the app and signing in, so it is as in the router: only what passes is there.
jest.mock('expo-router', () => {
  function Stack({ children }: { children: React.ReactNode }) {
    return children;
  }
  Stack.Protected = function Protected({ guard, children }: { guard: boolean; children: React.ReactNode }) {
    return guard ? children : null;
  };
  Stack.Screen = function Screen({ name }: { name: string }) {
    return jest.requireActual('react').createElement(name === '(app)' ? MockApp : 'SignIn');
  };
  return {
    Stack,
    ThemeProvider: ({ children }: { children: React.ReactNode }) => children,
    DefaultTheme: { colors: {} },
    DarkTheme: { colors: {} },
    SplashScreen: { preventAutoHideAsync: () => {}, hide: () => {} },
  };
});
jest.mock('expo-status-bar', () => ({ StatusBar: () => null }));
jest.mock('react-native-gesture-handler', () => ({ GestureHandlerRootView: ({ children }: { children: React.ReactNode }) => children }));
jest.mock('react-native-keyboard-controller', () => ({ KeyboardProvider: ({ children }: { children: React.ReactNode }) => children, KeyboardController: { preload: () => {} } }));
jest.mock('@/components/native/message-bar', () => ({ Messages: () => null }));
jest.mock('@/components/ui/ask-sheet', () => ({ AskSheet: () => null }));
jest.mock('@/components/account/update-screen', () => ({ UpdateScreen: () => null }));
jest.mock('@/components/native/error-boundary', () => ({ ErrorBoundary: ({ children }: { children: React.ReactNode }) => children }));
jest.mock('@/lib/appearance', () => ({}));
jest.mock('@/lib/sheets', () => ({ closeSheets: async () => {} }));
jest.mock('@/components/account/sheets', () => ({ AccountSheets: () => null }));
jest.mock('@/data/home', () => ({}));
jest.mock('@/data/list', () => ({}));
jest.mock('@/data/account', () => ({ useEnsureTimezone: () => {} }));
jest.mock('@/data/first-photos', () => ({ readyFirstPhotos: async () => {} }));
jest.mock('@/data/everything', () => ({ fetchEverything: () => mockFetchEverything() }));
jest.mock('@/hooks/use-notifications', () => ({ useNotifications: () => {} }));
jest.mock('@/hooks/use-saved-changes', () => ({ useSavedChanges: () => {} }));
jest.mock('@/hooks/use-today', () => ({ useToday: () => jest.requireActual('jotai').useAtomValue(mockToday) }));
jest.mock('@/hooks/use-styles', () => ({ useColors: () => ({}) }));
jest.mock('@/i18n', () => ({ useLanguage: () => {} }));

/** One query that is always old and one that only the server or a start makes old, as the real screens have. */
function MockApp() {
  const list = useQuery({ queryKey: keys.list, queryFn: mockFetchList, retry: false });
  const me = useQuery({ queryKey: keys.me, queryFn: mockFetchMe, staleTime: Infinity, retry: false });
  return jest.requireActual('react').createElement('App', { list: list.data, me: me.data });
}

const saved = (data: string, dataUpdatedAt: number) => ({ data, dataUpdatedAt, status: 'success', fetchStatus: 'idle' });
const HOUR = 3_600_000;
let changeAppState: (state: string) => void;
let screen: ReactTestRenderer;
const wait = (ms = 20) => act(() => new Promise<void>((resolve) => setTimeout(resolve, ms)));
const start = async () => {
  act(() => { screen = create(<Layout />); });
  // Until the saved data is read and the requests are over, however busy the computer is.
  for (let tries = 0; tries < 100 && !(screen.root.findAllByType('App' as never)[0]?.props.list && !queryClient.isFetching()); tries++) await wait();
  await wait();
};
const app = () => screen.root.findByType('App' as never).props;

// A timer for every forgotten query would keep Jest alive.
beforeAll(() => queryClient.setDefaultOptions({ queries: { ...queryClient.getDefaultOptions().queries, gcTime: Infinity } }));
beforeEach(async () => {
  mockIsOnline = true;
  AppState.currentState = 'active';
  jest.spyOn(AppState, 'addEventListener').mockImplementation((_type, listener) => {
    changeAppState = listener as typeof changeAppState;
    return { remove: () => {} } as ReturnType<typeof AppState.addEventListener>;
  });
  mockFetchList.mockReset().mockResolvedValue('new list');
  mockFetchMe.mockReset().mockResolvedValue('new me');
  const at = Date.now() - HOUR;
  await AsyncStorage.setItem(
    'fenne-v2-queries',
    JSON.stringify({
      timestamp: at,
      buster: savedCacheOptions('scope').buster,
      clientState: {
        mutations: [],
        queries: [[keys.list, 'old list'], [keys.me, 'old me']].map(([queryKey, data]) => ({
          queryKey,
          queryHash: JSON.stringify(queryKey),
          state: saved(data as string, at),
        })),
      },
    })
  );
});
afterEach(() => {
  act(() => screen.unmount());
  act(() => onlineManager.setOnline(true));
  queryClient.clear();
});

test('a start fetches everything once, also when the live connection opens', async () => {
  mockFetchEverything.mockClear();
  await start();
  expect(app()).toEqual({ list: 'new list', me: 'new me' });
  // The other screens get their data too, before anybody opens them.
  expect(mockFetchEverything).toHaveBeenCalledTimes(1);
  act(() => mockConnected());
  await wait();
  expect(mockFetchList).toHaveBeenCalledTimes(1);
  expect(mockFetchMe).toHaveBeenCalledTimes(1);
});

test('a live connection opened before the answers does not ask again', async () => {
  let answer!: (list: string) => void;
  mockFetchList.mockReturnValue(new Promise((resolve) => { answer = resolve; }));
  act(() => { screen = create(<Layout />); });
  for (let tries = 0; tries < 100 && !mockFetchList.mock.calls.length; tries++) await wait();
  act(() => mockConnected());
  answer('new list');
  await wait();
  expect(app().list).toBe('new list');
  expect(mockFetchList).toHaveBeenCalledTimes(1);
});

test('a live connection that comes back or opens late does fetch what may have changed', async () => {
  await start();
  act(() => mockConnected());
  act(() => mockConnected());
  await wait();
  expect(mockFetchList).toHaveBeenCalledTimes(2);
  expect(mockFetchMe).toHaveBeenCalledTimes(2);

  act(() => screen.unmount());
  await start();
  const calls = mockFetchList.mock.calls.length;
  const now = Date.now();
  jest.spyOn(Date, 'now').mockReturnValue(now + 60_000);
  act(() => mockConnected());
  await wait();
  jest.mocked(Date.now).mockRestore();
  expect(mockFetchList).toHaveBeenCalledTimes(calls + 1);
});

test('coming back to the app fetches everything once, and a panel of the system nothing', async () => {
  await start();
  act(() => { changeAppState('inactive'); changeAppState('background'); });
  await act(async () => changeAppState('active'));
  await wait();
  expect(mockFetchList).toHaveBeenCalledTimes(2);
  expect(mockFetchMe).toHaveBeenCalledTimes(2);

  act(() => changeAppState('inactive'));
  await act(async () => changeAppState('active'));
  await wait();
  expect(mockFetchMe).toHaveBeenCalledTimes(2);
});

test('a new day fetches everything once, in an app that stays open and in one that comes back', async () => {
  await start();
  act(() => getDefaultStore().set(mockToday, '2026-12-05'));
  await wait();
  expect(mockFetchList).toHaveBeenCalledTimes(2);
  expect(mockFetchMe).toHaveBeenCalledTimes(2);

  // In the morning both happen at once, long before the server answers.
  const answer = (value: string) => () => new Promise((resolve) => setTimeout(resolve, 10, value));
  mockFetchList.mockImplementation(answer('new list'));
  mockFetchMe.mockImplementation(answer('new me'));
  act(() => changeAppState('background'));
  await act(async () => {
    changeAppState('active');
    getDefaultStore().set(mockToday, '2026-12-06');
  });
  await wait();
  expect(mockFetchList).toHaveBeenCalledTimes(3);
  expect(mockFetchMe).toHaveBeenCalledTimes(3);
});

test('without a connection a signed-in person sees the app with the saved data', async () => {
  mockIsOnline = false;
  onlineManager.setOnline(false);
  await start();
  expect(screen.root.findAllByType('SignIn' as never)).toHaveLength(0);
  expect(app()).toEqual({ list: 'old list', me: 'old me' });
  expect(mockFetchList).not.toHaveBeenCalled();
  await act(async () => onlineManager.setOnline(true));
  await wait();
  expect(app()).toEqual({ list: 'new list', me: 'new me' });
});

test('when the server is down a signed-in person also keeps the saved data', async () => {
  mockFetchList.mockRejectedValue(new Error('Network request failed'));
  mockFetchMe.mockRejectedValue(new Error('Network request failed'));
  await start();
  expect(app()).toEqual({ list: 'old list', me: 'old me' });
});
