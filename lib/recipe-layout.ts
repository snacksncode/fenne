import * as SecureStore from 'expo-secure-store';
import { atom, getDefaultStore, useAtomValue } from 'jotai';

export type RecipeLayout = 'tiles' | 'list';

const KEY = 'recipe-layout';
const layoutAtom = atom<RecipeLayout>(SecureStore.getItem(KEY) === 'list' ? 'list' : 'tiles');

export const useRecipeLayout = () => useAtomValue(layoutAtom);

export function chooseRecipeLayout(layout: RecipeLayout) {
  SecureStore.setItem(KEY, layout);
  getDefaultStore().set(layoutAtom, layout);
}
