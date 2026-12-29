import * as SecureStore from 'expo-secure-store';
import { atom, getDefaultStore, useAtomValue } from 'jotai';

/** Recipes as `tiles` in two columns, or as a `list` of low cards, one under another. */
export type RecipeLayout = 'tiles' | 'list';

const KEY = 'recipe-layout';
/** Kept on this phone, because each person in a household can like another one. */
const layoutAtom = atom<RecipeLayout>(SecureStore.getItem(KEY) === 'list' ? 'list' : 'tiles');

export const useRecipeLayout = () => useAtomValue(layoutAtom);

export function chooseRecipeLayout(layout: RecipeLayout) {
  SecureStore.setItem(KEY, layout);
  getDefaultStore().set(layoutAtom, layout);
}
