import AsyncStorage from '@react-native-async-storage/async-storage';
import { useEffect, useState } from 'react';
import { isDeepEqual, pick, pickBy } from 'remeda';
import { useFamily, useMe } from '@/data/account';
import { keys } from '@/data/keys';
import type { ProductDTO } from '@/data/products';
import type { ImportedIngredientDTO, ImportedRecipeDTO, RecipeInput } from '@/data/recipes';
import { queryClient } from '@/query-client';
import { isHtmlEmpty } from '@/utils/is-html-empty';

/** `text` and `uncertain` are there only after an import. */
export type DraftIngredient = Omit<ImportedIngredientDTO, 'text' | 'uncertain'> &
  Partial<Pick<ImportedIngredientDTO, 'text' | 'uncertain'>>;

/** A recipe that is being written. */
export type RecipeDraft = Omit<RecipeInput, 'ingredients'> & {
  ingredients: DraftIngredient[];
  /** A new picture for `useSetRecipePhoto`, once the recipe is saved. */
  photo?: string | null;
  /** The saved recipe that the changes were made to. Only when one is edited. */
  base?: RecipeDraft;
  /** Of a new recipe, since the first try to save it. `sent` is what may already be saved, because no answer came or the server crashed. */
  request?: { id: string; sent?: RecipeInput; hasCrashed?: boolean };
};

export const draftFromImport = ({ name, photo_url, problem, ...recipe }: ImportedRecipeDTO): RecipeDraft => ({
  ...recipe,
  name: name ?? '',
  photo: photo_url,
});

/**
 * When a recipe could not be read: a pasted text waits in the preparation and a link stays in the recipe, so that
 * nothing has to be pasted again.
 */
export function draftByHand(source: { url: string } | { text: string } | null, name = ''): RecipeDraft {
  if (!source) return { name, ingredients: [] };
  if ('url' in source) return { name, ingredients: [], source_url: source.url };
  const escaped = source.text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
  const lines = escaped.split('\n').filter((line) => line.trim());
  return { name, ingredients: [], notes: lines.map((line) => `<p>${line.trim()}</p>`).join('') };
}

/** For `useCreateRecipe` and `useUpdateRecipe`. */
export const recipeInput = ({ photo, base, request, ingredients, ...recipe }: RecipeDraft): RecipeInput => ({
  ...recipe,
  name: recipe.name.trim(),
  ...(recipe.notes !== undefined && { notes: isHtmlEmpty(recipe.notes ?? '') ? null : recipe.notes }),
  ...(recipe.reminder_text !== undefined && { reminder_text: recipe.reminder_text?.trim() || null }),
  ingredients: ingredients.map(({ product_id, name, label, quantity, unit }) => ({
    ...(product_id === null ? { name } : { product_id }),
    label,
    quantity,
    unit,
  })),
});

/** Only what is different, so that saving it leaves alone what somebody else has changed in the meantime. */
export const changedFields = (before: RecipeInput, after: RecipeInput): Partial<RecipeInput> =>
  pickBy(after, (value, field) => !isDeepEqual<unknown>(value ?? null, before[field] ?? null));

/** The changes from a draft made to the recipe as it is now, which may be newer than the one they were made to. */
export function draftOnTopOf<T extends RecipeDraft>(current: T, draft: T): T {
  const changed = changedFields(recipeInput(draft.base ?? current), recipeInput(draft));
  return {
    ...current,
    ...pick(draft as RecipeDraft, Object.keys(changed) as (keyof RecipeInput)[]),
    ...(draft.photo !== undefined && { photo: draft.photo }),
  };
}

/** A draft may have waited since before a change of the language or of a product's name. */
function withCurrentNames(draft: RecipeDraft): RecipeDraft {
  const names = new Map(queryClient.getQueryData<ProductDTO[]>(keys.products)?.map(({ id, name }) => [id, name]));
  return {
    ...draft,
    ingredients: draft.ingredients.map((one) => ({ ...one, name: names.get(one.product_id ?? 0) ?? one.name })),
  };
}

// Saves go one after another, so an older one never wins.
let writing: Promise<unknown> = Promise.resolve();
const write = (task: () => Promise<unknown>) => {
  writing = writing.then(task).catch(console.error);
  return writing;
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
      .then((draft) => (draft ? withCurrentNames(JSON.parse(draft)) : null))
      .catch(() => null)
      .then((draft) => isCurrent && setSaved(draft));
    return () => {
      isCurrent = false;
    };
  }, [me, household, key]);

  return {
    saved,
    /** Call it after every change. Ends when it is on the phone. `saved` stays what it was when the screen was opened. */
    save: (draft: RecipeDraft) => write(() => AsyncStorage.setItem(key, JSON.stringify(draft))),
    /** Call it when the recipe is saved, or when the person does not want the draft. */
    discard: () => write(() => AsyncStorage.removeItem(key)),
  };
}
