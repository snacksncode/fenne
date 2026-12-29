import AsyncStorage from '@react-native-async-storage/async-storage';
import { File, Paths } from 'expo-file-system';
import { clearSharedPayloads, getSharedPayloads } from 'expo-sharing';
import { atom, getDefaultStore, useAtomValue } from 'jotai';

/** A link, a text or pictures from "Udostępnij" of another app. `photos` are addresses of pictures on the phone. */
export type Shared = { text: string; photos: string[] };

const KEY = 'fenne-v2-shared';
const store = getDefaultStore();
const sharedAtom = atom<Shared | null>(null);

/** A shared picture goes away together with what was shared, so it needs a place of its own. */
function keep(uri: string, index: number) {
  const picture = new File(Paths.cache, `shared-${Date.now()}-${index}`);
  new File(uri).copySync(picture);
  return picture.uri;
}

/**
 * Takes over what was shared. It waits here, also on the disk, until somebody is signed in and the import can open,
 * because Android forgets it together with the app.
 */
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
    // The web has no such thing, and a broken one must not stop the app from starting.
    console.warn(error);
  }
}

/** After the app was closed before the import could open. */
export async function restoreShared() {
  const saved = await AsyncStorage.getItem(KEY).catch(() => null);
  if (saved && !store.get(sharedAtom)) store.set(sharedAtom, { photos: [], ...JSON.parse(saved) });
}

export const useSharedThing = () => useAtomValue(sharedAtom, { store });

/** The import has it now, so it must not open again. */
export function forgetShared() {
  store.set(sharedAtom, null);
  AsyncStorage.removeItem(KEY).catch(console.error);
}
