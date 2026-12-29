import AsyncStorage from '@react-native-async-storage/async-storage';
import { useEffect } from 'react';
import { act, create, type ReactTestRenderer } from 'react-test-renderer';
import { redirectSystemPath } from '@/app/+native-intent';
import { forgetShared, useSharedThing } from '@/lib/shared';
import { useShared } from './use-shared';

const mockNative: { payloads: { value: string; shareType: string }[] } = { payloads: [] };
const mockNavigate = jest.fn();
jest.mock('expo-sharing', () => ({
  getSharedPayloads: () => mockNative.payloads,
  clearSharedPayloads: () => { mockNative.payloads = []; },
}));
const mockCopied: string[] = [];
jest.mock('expo-file-system', () => ({
  Paths: { cache: 'file://cache' },
  File: class {
    uri: string;
    constructor(...parts: string[]) { this.uri = parts.join('/'); }
    copySync() { mockCopied.push(this.uri); }
  },
}));
jest.mock('expo-router', () => ({ router: { navigate: (to: string) => mockNavigate(to) } }));
jest.mock('@/lib/sheets', () => ({ closeSheets: async () => {} }));

const LINK = 'https://example.com/leczo';
const PATH = 'fenne-meals://expo-sharing';

let app: ReactTestRenderer | undefined;
let text: string | undefined;
let photos: string[] | undefined;
function SignedIn() {
  useShared();
  const shared = useSharedThing();
  useEffect(() => {
    text = shared?.text;
    photos = shared?.photos;
  });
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

it('takes a text with a link', async () => {
  share(`Zobacz!\n${LINK}`, 'text');
  await signIn();
  expect([text, photos]).toEqual([`Zobacz!\n${LINK}`, []]);
});

it('takes a picture and keeps it after the shared one is gone', async () => {
  share('file://kartka.jpg', 'image');
  await signIn();
  expect(mockCopied).toEqual(['file://kartka.jpg']);
  expect([text, photos]).toEqual(['', [expect.stringMatching(/^file:\/\/cache\/shared-/)]]);
});

it('leaves other links alone', () => {
  expect(redirectSystemPath({ path: 'fenne-meals://recipe/1', initial: true })).toBe('fenne-meals://recipe/1');
});
