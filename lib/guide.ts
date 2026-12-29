import * as SecureStore from 'expo-secure-store';
import { atom, getDefaultStore, useAtomValue } from 'jotai';

type Guide = 'on' |'done' | null;

const KEY = 'guide';
const DONE_FOR = 6000;
const store = getDefaultStore();
const guideAtom = atom<Guide>(SecureStore.getItem(KEY) ? 'on' : null);

export const useGuideState = () => useAtomValue(guideAtom, { store });

export function startGuide() {
  part = 0;
  SecureStore.setItem(KEY, 'on');
  store.set(guideAtom, 'on');
}
export function stopGuide() {
  if (store.get(guideAtom) === null) return;
  void SecureStore.deleteItemAsync(KEY);
  store.set(guideAtom, null);
}
export function finishGuide() {
  if (store.get(guideAtom) !== 'on') return;
  stopGuide();
  store.set(guideAtom, 'done');
  setTimeout(() => store.get(guideAtom) === 'done' && stopGuide(), DONE_FOR);
}

let part = 0;
export const seenPart = () => part;
export const seePart = (next: number) => {
  part = next;
};
