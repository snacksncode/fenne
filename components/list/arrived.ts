import { atom, getDefaultStore, useAtomValue } from 'jotai';

const arrivedAtom = atom<readonly number[]>([]);

export const setArrived = (productIds: number[]) => getDefaultStore().set(arrivedAtom, productIds);
export const useArrived = () => useAtomValue(arrivedAtom, { store: getDefaultStore() });
