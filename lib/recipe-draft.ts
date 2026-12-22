import AsyncStorage from '@react-native-async-storage/async-storage';
import { useEffect, useState } from 'react';
import { useFamily, useMe } from '@/data/account';
import type { ImportedIngredientDTO, ImportedRecipeDTO, RecipeInput } from '@/data/recipes';

/** `text` and `uncertain` are there only after an import. */
export type DraftIngredient = Omit<ImportedIngredientDTO, 'text' | 'uncertain'> &
  Partial<Pick<ImportedIngredientDTO, 'text' | 'uncertain'>>;

/** A recipe that is being written. */
export type RecipeDraft = Omit<RecipeInput, 'ingredients'> & {
  ingredients: DraftIngredient[];
  /** A new picture for `useSetRecipePhoto`, once the recipe is saved. */
  photo?: string | null;
};

export const draftFromImport = ({ name, photo_url, problem, ...recipe }: ImportedRecipeDTO): RecipeDraft => ({
  ...recipe,
  name: name ?? '',
  photo: photo_url,
});

/** For `useCreateRecipe` and `useUpdateRecipe`. */
export const recipeInput = ({ photo, ingredients, ...recipe }: RecipeDraft): RecipeInput => ({
  ...recipe,
  ingredients: ingredients.map(({ product_id, name, label, quantity, unit }) => ({
    ...(product_id === null ? { name } : { product_id }),
    label,
    quantity,
    unit,
  })),
});

// Saves go one after another, so an older one never wins.
let writing: Promise<unknown> = Promise.resolve();
const write = (task: () => Promise<unknown>) => {
  writing = writing.then(task).catch(console.error);
};

/**
 * Keeps an unsaved recipe on the phone, for one person in one household. `recipeId` is the edited recipe; without it,
 * the draft is of a new one. `saved` is undefined while it is being read and null when there is none.
 */
export function useRecipeDraft(recipeId?: number) {
  const me = useMe().data?.id;
  const household = useFamily().data?.id;
  const key = `fenne-v2-recipe-draft-${me}-${household}-${recipeId ?? 'new'}`;
  const [saved, setSaved] = useState<RecipeDraft | null>();

  useEffect(() => {
    if (!me || !household) return;
    let isCurrent = true;
    void writing
      .then(() => AsyncStorage.getItem(key))
      .catch(() => null)
      .then((draft) => isCurrent && setSaved(draft ? JSON.parse(draft) : null));
    return () => {
      isCurrent = false;
    };
  }, [me, household, key]);

  return {
    saved,
    /** Call it after every change. `saved` stays what it was when the screen was opened. */
    save: (draft: RecipeDraft) => write(() => AsyncStorage.setItem(key, JSON.stringify(draft))),
    /** Call it when the recipe is saved, or when the person does not want the draft. */
    discard: () => write(() => AsyncStorage.removeItem(key)),
  };
}
