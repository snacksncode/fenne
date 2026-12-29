/// <reference types="jest" />
import { AppState } from 'react-native';
import { act, create, type ReactTestRenderer } from 'react-test-renderer';
import { useTimerEnds } from '@/hooks/use-timer-ends';

let mockTimers: object[] = [];
const mockRing = jest.fn();
jest.mock('react-i18next', () => ({ useTranslation: () => ({ t: mockSame }) }));
const mockSame = (key: string) => key;
jest.mock('@/data/cooking', () => ({ useTimers: () => ({ timers: mockTimers }) }));
jest.mock('@/lib/haptics', () => ({ haptics: { done: () => {} } }));
jest.mock('@/lib/timer-sound', () => ({ ring: () => mockRing() }));

function Screens() {
  useTimerEnds();
  return null;
}
const timer = (seconds: number | null) => ({ name: 'Gotuj', endsAt: seconds === null ? null : Date.now() + seconds * 1000 });
let app: ReactTestRenderer;
const open = (timers: object[]) => {
  mockTimers = timers;
  act(() => { app = create(<Screens />); });
};
const wait = (seconds: number) => act(() => jest.advanceTimersByTime(seconds * 1000));

beforeEach(() => {
  jest.useFakeTimers();
  jest.clearAllMocks();
});
afterEach(() => {
  act(() => app.unmount());
  jest.useRealTimers();
});

it('rings once for every timer when it ends, and not for a paused one', () => {
  open([timer(5), timer(60), timer(null)]);
  wait(4);
  expect(mockRing).not.toHaveBeenCalled();
  wait(2);
  expect(mockRing).toHaveBeenCalledTimes(1);
  wait(60);
  expect(mockRing).toHaveBeenCalledTimes(2);
  wait(600);
  expect(mockRing).toHaveBeenCalledTimes(2);
});

it('is silent about what ended before the app was opened or while it was away', () => {
  open([timer(-30), timer(60)]);
  wait(1);
  jest.setSystemTime(Date.now() + 5 * 60_000);
  wait(60);
  expect(mockRing).not.toHaveBeenCalled();
});

it('leaves the end to the notification when the app still runs in the background', () => {
  const before = AppState.currentState;
  AppState.currentState = 'background';
  open([timer(5)]);
  wait(6);
  AppState.currentState = before;
  wait(60);
  expect(mockRing).not.toHaveBeenCalled();
});
