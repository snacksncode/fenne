import AsyncStorage from '@react-native-async-storage/async-storage';
import { clearSharedPayloads, getSharedPayloads } from 'expo-sharing';
import { atom, getDefaultStore, useAtomValue } from 'jotai';

/** A link or a text from "Udostępnij" of another app. It is empty after a picture, which cannot be read yet. */
type Shared = { text: string };

const KEY = 'fenne-v2-shared';
const store = getDefaultStore();
const sharedAtom = atom<Shared | null>(null);

/**
 * Takes over what was shared. It waits here, also on the disk, until somebody is signed in and the import can open,
 * because Android forgets it together with the app.
 */
export function receiveShared() {
  try {
    const payloads = getSharedPayloads();
    if (!payloads.length) return;
    const text = (payloads.find(({ shareType }) => shareType === 'url') ?? payloads.find(({ shareType }) => shareType === 'text'))?.value;
    const shared = { text: text?.trim() ?? '' };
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
  if (saved && !store.get(sharedAtom)) store.set(sharedAtom, JSON.parse(saved));
}

export const useSharedText = () => useAtomValue(sharedAtom, { store });

/** The import has it now, so it must not open again. */
export function forgetShared() {
  store.set(sharedAtom, null);
  AsyncStorage.removeItem(KEY).catch(console.error);
}
