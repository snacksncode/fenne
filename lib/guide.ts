import * as SecureStore from 'expo-secure-store';
import { atom, getDefaultStore, useAtomValue } from 'jotai';

/**
 * Leads somebody new through the app with one dish: a recipe, a day in the Menu, the List. Only whether it is on is kept
 * here. How far they are is seen from what they have, in `useGuide`, so it can be left and taken up again at any time.
 */
type Guide = 'on' | /** Everything is done, for a moment. */ 'done' | null;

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
/** Closed, or another person or household is here now. */
export function stopGuide() {
  if (store.get(guideAtom) === null) return;
  void SecureStore.deleteItemAsync(KEY);
  store.set(guideAtom, null);
}
/** The shopping is on the List. */
export function finishGuide() {
  if (store.get(guideAtom) !== 'on') return;
  stopGuide();
  store.set(guideAtom, 'done');
  setTimeout(() => store.get(guideAtom) === 'done' && stopGuide(), DONE_FOR);
}

/** How much of the ring was last seen, so that it goes on from there on another screen. */
let part = 0;
export const seenPart = () => part;
export const seePart = (next: number) => {
  part = next;
};
