import Constants from 'expo-constants';
import { atom, getDefaultStore, useAtomValue } from 'jotai';

/** The server compares it with the oldest version that it still answers. */
export const APP_VERSION = Constants.expoConfig?.version ?? '';

/** Not saved: the updated app starts anew and asks again. */
const outdatedAtom = atom(false);
export const getIsOutdated = () => getDefaultStore().get(outdatedAtom);
export const useIsOutdated = () => useAtomValue(outdatedAtom);
export const setIsOutdated = (isOutdated: boolean) => getDefaultStore().set(outdatedAtom, isOutdated);
