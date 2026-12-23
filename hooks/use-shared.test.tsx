import AsyncStorage from '@react-native-async-storage/async-storage';
import { useEffect } from 'react';
import { act, create, type ReactTestRenderer } from 'react-test-renderer';
import { redirectSystemPath } from '@/app/+native-intent';
import { forgetShared, useSharedText } from '@/lib/shared';
import { useShared } from './use-shared';

const mockNative: { payloads: { value: string; shareType: string }[] } = { payloads: [] };
const mockNavigate = jest.fn();
jest.mock('expo-sharing', () => ({
  getSharedPayloads: () => mockNative.payloads,
  clearSharedPayloads: () => { mockNative.payloads = []; },
}));
jest.mock('expo-router', () => ({ useRouter: () => ({ navigate: mockNavigate }) }));
jest.mock('@/lib/sheet-context', () => ({ useSheets: () => ({ dismissAll: async () => {} }) }));

const LINK = 'https://example.com/leczo';
const PATH = 'fenne-meals://expo-sharing';

let app: ReactTestRenderer | undefined;
let text: string | undefined;
function SignedIn() {
  useShared();
  const shared = useSharedText();
  useEffect(() => { text = shared?.text; });
  return null;
}
const signIn = () => act(async () => { app = create(<SignedIn />); });
const share = (value: string, shareType = 'url', initial = true) => {
  mockNative.payloads = [{ value, shareType }];
  return redirectSystemPath({ path: PATH, initial });
};

beforeEach(async () => {
  act(() => app?.unmount());
  app = undefined;
  mockNative.payloads = [];
  forgetShared();
  await AsyncStorage.clear();
  mockNavigate.mockClear();
});

it('keeps a shared link until somebody is signed in', async () => {
  expect(share(LINK)).toBe('/');
  expect(mockNavigate).not.toHaveBeenCalled();
  await signIn();
  expect(mockNavigate.mock.calls).toEqual([['/import']]);
  expect(text).toBe(LINK);
});

it('keeps it also when the app is closed before signing in', async () => {
  share(LINK);
  const saved = await AsyncStorage.getItem('fenne-v2-shared');
  forgetShared();
  await AsyncStorage.setItem('fenne-v2-shared', saved!);
  await signIn();
  expect(text).toBe(LINK);
});

it('stays on the screen that is open, and opens the import for every link, also the same one', async () => {
  await signIn();
  for (let times = 1; times <= 2; times++) {
    await act(async () => { expect(share(LINK, 'url', false)).toBe(''); });
    expect(mockNavigate).toHaveBeenCalledTimes(times);
    act(forgetShared);
  }
});

it('takes a text with a link, and says so when it was a picture', async () => {
  share(`Zobacz!\n${LINK}`, 'text');
  await signIn();
  expect(text).toBe(`Zobacz!\n${LINK}`);
  await act(async () => { share('file://kartka.jpg', 'image', false); });
  expect(text).toBe('');
});

it('leaves other links alone', () => {
  expect(redirectSystemPath({ path: 'fenne-meals://recipe/1', initial: true })).toBe('fenne-meals://recipe/1');
});
