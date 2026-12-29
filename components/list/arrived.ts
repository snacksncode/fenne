import { atom, getDefaultStore, useAtomValue } from 'jotai';

const arrivedAtom = atom<readonly number[]>([]);

/** Products that the shopping has just put on the List. The List shows them once the screen above is gone. */
export const setArrived = (productIds: number[]) => getDefaultStore().set(arrivedAtom, productIds);
export const useArrived = () => useAtomValue(arrivedAtom, { store: getDefaultStore() });
