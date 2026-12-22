import { atom } from 'jotai';
import type { DraftIngredient } from '@/lib/recipe-draft';

/** What the screen for adding ingredients does. The form under it sets it just before it opens the screen. */
export const addingAtom = atom<{
  /** Everything added so far, after each change. */
  onChange: (added: DraftIngredient[]) => void;
  /** Goes back after the first one. */
  isOne?: boolean;
}>({ onChange: () => {} });
