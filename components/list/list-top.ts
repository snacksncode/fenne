import { atom, getDefaultStore, useAtomValue } from 'jotai';

const visitAtom = atom(0);

/** After the shopping has been added, the List opens at its top. */
export const showListFromTop = () => getDefaultStore().set(visitAtom, (visit) => visit + 1);
export const useListVisit = () => useAtomValue(visitAtom, { store: getDefaultStore() });
