import AsyncStorage from '@react-native-async-storage/async-storage';
import { File, Paths } from 'expo-file-system';
import { clearSharedPayloads, getSharedPayloads } from 'expo-sharing';
import { atom, getDefaultStore, useAtomValue } from 'jotai';

export type Shared = { text: string; photos: string[] };

const KEY = 'fenne-v2-shared';
const store = getDefaultStore();
const sharedAtom = atom<Shared | null>(null);

function keep(uri: string, index: number) {
  const picture = new File(Paths.cache, `shared-${Date.now()}-${index}`);
  new File(uri).copySync(picture);
  return picture.uri;
}

export function receiveShared() {
  try {
    const payloads = getSharedPayloads();
    if (!payloads.length) return;
    const text = (payloads.find(({ shareType }) => shareType === 'url') ?? payloads.find(({ shareType }) => shareType === 'text'))?.value;
    const photos = payloads.filter(({ shareType }) => shareType === 'image').map(({ value }, index) => keep(value, index));
    const shared = { text: text?.trim() ?? '', photos };
    store.set(sharedAtom, shared);
    AsyncStorage.setItem(KEY, JSON.stringify(shared)).catch(console.error);
    clearSharedPayloads();
  } catch (error) {
    console.warn(error);
  }
}

export async function restoreShared() {
  const saved = await AsyncStorage.getItem(KEY).catch(() => null);
  if (saved && !store.get(sharedAtom)) store.set(sharedAtom, { photos: [], ...JSON.parse(saved) });
}

export const useSharedThing = () => useAtomValue(sharedAtom, { store });

export function forgetShared() {
  store.set(sharedAtom, null);
  AsyncStorage.removeItem(KEY).catch(console.error);
}
