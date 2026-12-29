/// <reference types="jest" />
import { act, create, type ReactTestRenderer } from 'react-test-renderer';
import { MessageBar, RefusedChangeBar } from '@/components/native/message-bar';
import { ApiError } from '@/lib/errors';

let mockRefused: { error: Error; thing: string | null; dismiss: () => void };
const mockHide = jest.fn();
let mockReconnect: () => void;
const mockOffline = { text: 'offline', isOffline: true };
let mockMessage: { text: string; isOffline?: boolean; undo?: () => void } = mockOffline;
jest.mock('react-i18next', () => ({
  useTranslation: () => ({ t: (key: string | string[], values?: { thing: string }) => [key, values?.thing ?? []].flat(2).slice(0, values ? 2 : 1).join(' ') }),
}));
jest.mock('react-native-gesture-handler', () => ({ GestureDetector: 'GestureDetector', GestureHandlerRootView: 'GestureHandlerRootView', usePanGesture: () => ({}) }));
jest.mock('@lodev09/react-native-true-sheet', () => ({ TrueSheetOverlay: 'TrueSheetOverlay' }));
jest.mock('react-native-worklets', () => ({ scheduleOnRN: () => {} }));
jest.mock('react-native-safe-area-context', () => ({ useSafeAreaInsets: () => ({ top: 0 }) }));
jest.mock('@/components/native/text', () => ({ Text: 'Text' }));
jest.mock('@/hooks/use-reconnect', () => ({ useReconnect: (callback: () => void) => { mockReconnect = callback; } }));
jest.mock('@/lib/changes', () => ({ useFailedChange: () => mockRefused }));
jest.mock('@/lib/haptics', () => ({ haptics: { refuse: jest.fn(), tap: jest.fn() } }));
jest.mock('@/lib/message', () => ({ useMessage: () => mockMessage, hideMessage: () => mockHide() }));

let app: ReactTestRenderer;
const draw = (element: React.ReactElement) => act(() => { app = create(element); });
const text = () => app.root.findAllByType('Text' as never)[0].props.children;
const refuse = (thing: string | null) => {
  mockRefused = { error: new ApiError(500, {}), thing, dismiss: jest.fn() };
  draw(<RefusedChangeBar />);
};
afterEach(() => {
  act(() => app.unmount());
  jest.useRealTimers();
  mockMessage = mockOffline;
});

it('names what was not saved, when the phone knew it', () => {
  refuse('masło');
  expect(text()).toBe('change_refused_named masło errors:server');
});

it('says only that a change was not saved when the thing has no name', () => {
  refuse(null);
  expect(text()).toBe('change_refused errors:server');
});

it('stays long enough to be read, also when the connection is back at once', () => {
  jest.useFakeTimers();
  draw(<MessageBar />);
  jest.advanceTimersByTime(1000);
  mockReconnect();
  expect(mockHide).not.toHaveBeenCalled();
  jest.advanceTimersByTime(4000);
  mockReconnect();
  expect(mockHide).toHaveBeenCalledTimes(1);
});

it('cuts a long name of what was deleted, but not the reason of a failure', () => {
  const lines = () => app.root.findAllByType('Text' as never)[0].props.numberOfLines;
  draw(<MessageBar />);
  expect(lines()).toBe(4);
  act(() => app.unmount());
  mockMessage = { text: 'deleted', undo: jest.fn() };
  draw(<MessageBar />);
  expect(lines()).toBe(2);
});

it('can always be closed, and stays closed for a refused change', () => {
  const press = (label: string) =>
    act(() => app.root.findAll((node) => typeof node.props.onPress === 'function' && node.props.accessibilityRole === 'button' && node.findAll((inner) => inner.props.children === label).length > 0)[0]!.props.onPress());
  mockHide.mockClear();
  draw(<MessageBar />);
  press('ok');
  expect(mockHide).toHaveBeenCalledTimes(1);
  act(() => app.unmount());
  refuse('masło');
  press('ok');
  expect(mockRefused.dismiss).toHaveBeenCalledTimes(1);
});
