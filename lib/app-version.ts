import Constants from 'expo-constants';
import { atom, getDefaultStore, useAtomValue } from 'jotai';

export const APP_VERSION = Constants.expoConfig?.version ?? '';

const outdatedAtom = atom(false);
export const getIsOutdated = () => getDefaultStore().get(outdatedAtom);
export const useIsOutdated = () => useAtomValue(outdatedAtom);
export const setIsOutdated = (isOutdated: boolean) => getDefaultStore().set(outdatedAtom, isOutdated);
