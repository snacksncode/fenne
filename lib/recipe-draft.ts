import { isDeepEqual, pickBy } from 'remeda';
import type { ImportedIngredientDTO, ImportedRecipeDTO, RecipeInput } from '@/data/recipes';
import { toParagraphs } from '@/lib/recipe-notes';
import { textLines } from '@/lib/recipe-text';
import { isHtmlEmpty } from '@/utils/is-html-empty';

/** `text`, `uncertain` and `alternatives` are there only after an import. */
export type DraftIngredient = Omit<ImportedIngredientDTO, 'text' | 'uncertain'> &
  Partial<Pick<ImportedIngredientDTO, 'text' | 'uncertain'>>;

/** A recipe that is being written. It is only on the screen: closed without saving, it is gone. */
export type RecipeDraft = Omit<RecipeInput, 'ingredients'> & {
  ingredients: DraftIngredient[];
  /** An ingredient that is still being written. */
  adding?: string;
  /** A new picture for `useSetRecipePhoto`, once the recipe is saved. */
  photo?: string | null;
  /** Addresses of the pictures in the text, for `useSetRecipePictures`. The first one has the key "1" there. */
  pictures?: string[];
};

/** Of a picture in the text that is not saved yet. */
export const newPicture = ({ pictures }: Pick<RecipeDraft, 'pictures'>, key: string): string | undefined => pictures?.[Number(key) - 1];
/** Those that are in the text now. */
export const newPictures = (draft: Pick<RecipeDraft, 'pictures' | 'notes'>) =>
  textLines(draft.notes ?? null).flatMap(({ kind, text: key }) => {
    const uri = kind === 'picture' && newPicture(draft, key);
    return uri ? [{ key, uri }] : [];
  });

/** `page` is where it was found: its address and the addresses of its pictures. What the recipe does not say stays as in an empty form. */
export const draftFromImport = (
  { name, meal_types, effort, is_partial, problem, ...recipe }: ImportedRecipeDTO,
  page?: { url: string; photo: string | null; pictures: string[] }
): RecipeDraft => ({
  ...recipe,
  name: name ?? '',
  ...(meal_types.length > 0 && { meal_types }),
  ...(effort && { effort }),
  ...(page && { source_url: page.url, photo: page.photo, pictures: page.pictures }),
});

/**
 * When a recipe could not be read: a pasted text waits in the preparation and a link stays in the recipe, so that
 * nothing has to be pasted again.
 */
export function draftByHand(source: { url: string } | { text: string } | null, name = ''): RecipeDraft {
  if (!source) return { name, ingredients: [] };
  if ('url' in source) return { name, ingredients: [], source_url: source.url };
  return { name, ingredients: [], notes: toParagraphs(source.text) };
}

/** For `useCreateRecipe` and `useUpdateRecipe`. */
export const recipeInput = ({ adding, photo, pictures, ingredients, ...recipe }: RecipeDraft): RecipeInput => ({
  ...recipe,
  name: recipe.name.trim(),
  ...(recipe.notes !== undefined && { notes: isHtmlEmpty(recipe.notes ?? '') ? null : recipe.notes }),
  ...(recipe.reminder_text !== undefined && { reminder_text: recipe.reminder_text?.trim() || null }),
  ingredients: ingredients.map(({ product_id, name, label, part, quantity, unit }) => ({
    ...(product_id === null ? { name } : { product_id }),
    label,
    ...(part && { part }),
    quantity,
    unit,
  })),
});

/** Only what is different, so that saving it leaves alone what somebody else has changed in the meantime. */
export const changedFields = (before: RecipeInput, after: RecipeInput): Partial<RecipeInput> =>
  pickBy(after, (value, field) => !isDeepEqual<unknown>(value ?? null, before[field] ?? null));

let imported: RecipeDraft | undefined;
/** From the import to the form that opens in its place. */
export const passImported = (draft: RecipeDraft) => void (imported = draft);
export const lastImported = () => imported;
