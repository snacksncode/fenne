import { nanoid } from 'nanoid/non-secure';
import { isEmptyish, omit } from 'remeda';
import type { RecipeDTO } from '@/data/recipes';
import { changedFields, type DraftIngredient, type RecipeDraft, recipeInput } from '@/lib/recipe-draft';
import { areSameNotes, readNotes, writeNotes } from '@/lib/recipe-notes';
import type { EditedPart } from '@/lib/recipe-writing';

export type EditedIngredient = DraftIngredient & { key: string };
export type IngredientHeading = { key: string; heading: string };
export type IngredientRow = EditedIngredient | IngredientHeading;

export type EditedRecipe = Omit<RecipeDraft, 'ingredients'> & {
  ingredients: IngredientRow[];
  written: EditedPart[] | null;
};

export const BLANK: RecipeDraft = { name: '', ingredients: [], meal_types: ['lunch'], effort: 'normal', suggest: true };

export const draftOf = ({ id: _, photo_id: __, ingredients, ...recipe }: RecipeDTO): RecipeDraft => ({
  ...recipe,
  ingredients: ingredients.map(({ product, label, part, quantity, unit }) => ({ product_id: product.id, name: product.name, label, part, quantity, unit })),
});

export const withKeys = <One extends object>(all: One[]) => all.map((one) => ({ key: nanoid(), ...one }));

export const toRows = (ingredients: DraftIngredient[]): IngredientRow[] =>
  ingredients.flatMap((one, index) => {
    const part = one.part ?? '';
    return withKeys<DraftIngredient | { heading: string }>(part === (ingredients[index - 1]?.part ?? '') ? [one] : [{ heading: part }, one]);
  });

export const isIngredient = (row: IngredientRow): row is EditedIngredient => !('heading' in row);

export const isUndecided = ({ alternatives }: EditedIngredient) => !!alternatives?.length;

const fromRows = (rows: IngredientRow[]): DraftIngredient[] => {
  let part: string | null = null;
  return rows.flatMap((row) => {
    if (isIngredient(row)) return [{ ...omit(row, ['key']), part, ...(row.quantity === 0 && { quantity: null, unit: null }) }];
    part = row.heading.trim() || null;
    return [];
  });
};

export function toEdited(draft: RecipeDraft): EditedRecipe {
  const written = readNotes(draft.notes ?? null);
  return { ...draft, ingredients: toRows(draft.ingredients), written: written && withKeys(written) };
}

export function toDraft({ written, ...draft }: EditedRecipe, original: RecipeDraft): RecipeDraft {
  const before = readNotes(original.notes ?? null);
  const isSame = written && before && areSameNotes(written, before);
  return {
    ...draft,
    ingredients: fromRows(draft.ingredients),
    ...(written && { notes: isSame ? original.notes : writeNotes(written) }),
  };
}

export const hasChanges = (original: RecipeDraft, draft: RecipeDraft) =>
  draft.photo !== original.photo || !!draft.adding?.trim() || !isEmptyish(changedFields(recipeInput(original), recipeInput(draft)));
