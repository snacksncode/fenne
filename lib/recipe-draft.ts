import { isDeepEqual, pickBy } from 'remeda';
import type { ImportedIngredientDTO, ImportedRecipeDTO, RecipeInput } from '@/data/recipes';
import { toParagraphs } from '@/lib/recipe-notes';
import { textLines } from '@/lib/recipe-text';
import { isHtmlEmpty } from '@/utils/is-html-empty';

export type DraftIngredient = Omit<ImportedIngredientDTO, 'text' | 'uncertain'> &
  Partial<Pick<ImportedIngredientDTO, 'text' | 'uncertain'>>;

export type RecipeDraft = Omit<RecipeInput, 'ingredients'> & {
  ingredients: DraftIngredient[];
  adding?: string;
  photo?: string | null;
  pictures?: string[];
};

export const newPicture = ({ pictures }: Pick<RecipeDraft, 'pictures'>, key: string): string | undefined => pictures?.[Number(key) - 1];
export const newPictures = (draft: Pick<RecipeDraft, 'pictures' | 'notes'>) =>
  textLines(draft.notes ?? null).flatMap(({ kind, text: key }) => {
    const uri = kind === 'picture' && newPicture(draft, key);
    return uri ? [{ key, uri }] : [];
  });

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

export function draftByHand(source: { url: string } | { text: string } | null, name = ''): RecipeDraft {
  if (!source) return { name, ingredients: [] };
  if ('url' in source) return { name, ingredients: [], source_url: source.url };
  return { name, ingredients: [], notes: toParagraphs(source.text) };
}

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

export const changedFields = (before: RecipeInput, after: RecipeInput): Partial<RecipeInput> =>
  pickBy(after, (value, field) => !isDeepEqual<unknown>(value ?? null, before[field] ?? null));

let imported: RecipeDraft | undefined;
export const passImported = (draft: RecipeDraft) => void (imported = draft);
export const lastImported = () => imported;
