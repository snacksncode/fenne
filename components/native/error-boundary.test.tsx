/// <reference types="jest" />
import { SplashScreen } from 'expo-router';
import { act, create, type ReactTestRenderer } from 'react-test-renderer';
import { forgetCrash, forgetServerData, rememberCrash } from '@/lib/session';
import { ErrorBoundary } from './error-boundary';

jest.mock('@/lib/session', () => ({
  forgetCrash: jest.fn(async () => {}),
  forgetServerData: jest.fn(async () => {}),
  rememberCrash: jest.fn(async () => {}),
}));
jest.mock('expo-router', () => ({ SplashScreen: { hide: jest.fn() } }));
jest.mock('react-i18next', () => ({ useTranslation: () => ({ t: (key: string) => key }) }));
jest.mock('@/components/native/button', () => ({ Button: 'Button' }));
jest.mock('@/components/native/empty-tile', () => ({ EmptyTile: 'EmptyTile' }));
jest.mock('@/components/native/text', () => ({ Text: 'Text' }));

let isBroken: boolean;
let screen: ReactTestRenderer;
const App = () => {
  if (isBroken) throw new Error('Broken data');
  return 'app';
};
const retry = () => act(async () => screen.root.findByType('Button' as never).props.onPress());

beforeEach(() => {
  jest.useFakeTimers();
  jest.clearAllMocks();
  jest.spyOn(console, 'error').mockImplementation(() => {});
  isBroken = true;
  act(() => {
    screen = create(<ErrorBoundary><App /></ErrorBoundary>);
  });
});
afterEach(() => {
  act(() => screen.unmount());
  jest.restoreAllMocks();
  jest.useRealTimers();
});

it('first only tries again, and forgets the data from the server when the crash comes back', async () => {
  expect(rememberCrash).toHaveBeenCalledTimes(1);
  expect(SplashScreen.hide).toHaveBeenCalledTimes(1);
  await retry();
  expect(forgetServerData).not.toHaveBeenCalled();
  // The app is drawn only after the data is gone.
  jest.mocked(forgetServerData).mockImplementation(async () => { isBroken = false; });
  await retry();
  expect(forgetServerData).toHaveBeenCalledTimes(1);
  expect(screen.toJSON()).toBe('app');
});

it('takes a crash for a first one when the app has run well for a while', async () => {
  isBroken = false;
  await retry();
  expect(forgetCrash).not.toHaveBeenCalled();
  act(() => jest.advanceTimersByTime(60_000));
  expect(forgetCrash).toHaveBeenCalledTimes(1);

  isBroken = true;
  act(() => screen.update(<ErrorBoundary><App /></ErrorBoundary>));
  await retry();
  expect(forgetServerData).not.toHaveBeenCalled();
});

it('does not say that the app runs well while the crash is on the screen', async () => {
  await retry();
  act(() => jest.advanceTimersByTime(60_000));
  expect(forgetCrash).not.toHaveBeenCalled();
});
