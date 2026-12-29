import { nanoid } from 'nanoid/non-secure';
import { useRef } from 'react';
import { isEmptyish, keys, pick } from 'remeda';
import { type RecipeInput, useCreateRecipe, useUpdateRecipe } from '@/data/recipes';
import { ApiError } from '@/lib/errors';
import { changedFields, recipeInput, type RecipeDraft } from '@/lib/recipe-draft';

/** Then it is not saved for sure. After a crash or a lost answer it may be. */
const isRefused = (error: unknown) => error instanceof ApiError && error.status < 500;

/** Saves what was written, without its photo. */
export function useSaveRecipe() {
  const { mutateAsync: create } = useCreateRecipe();
  const { mutateAsync: update } = useUpdateRecipe();
  /** Of a new recipe, since the first try to save it. `sent` is what may already be saved, because no answer came or the server crashed. */
  const request = useRef<{ id: string; sent?: RecipeInput; hasCrashed?: boolean }>(undefined);

  /** What was changed without an answer. It may be saved, so the next try says also what these fields are now. */
  const unanswered = useRef<(keyof RecipeInput)[]>([]);

  const updateFrom = async (id: number, before: RecipeInput, input: RecipeInput) => {
    const earlier = unanswered.current;
    const changes = { ...pick(input, earlier), ...changedFields(before, input) };
    if (isEmptyish(changes)) return;
    unanswered.current = keys(changes);
    await update({ id, ...changes }).catch((error: unknown) => {
      if (isRefused(error)) unanswered.current = earlier;
      throw error;
    });
    unanswered.current = [];
  };
  const change = async (id: number, base: RecipeDraft, draft: RecipeDraft) => {
    await updateFrom(id, recipeInput(base), recipeInput(draft));
    return id;
  };

  /**
   * When an answer was lost, the next try sends exactly the same again, and only then what was changed since: the server
   * returns the recipe it has without reading the rest. After a crash it sends what is there now, because the first
   * version could crash the server every time.
   */
  const add = async (draft: RecipeDraft) => {
    const input = recipeInput(draft);
    const { id: request_id, sent = input, hasCrashed } = request.current ?? { id: nanoid() };
    request.current = { id: request_id, sent, hasCrashed };
    const created = await create({ ...(hasCrashed ? input : sent), request_id }).catch((error: unknown) => {
      if (isRefused(error)) request.current = { id: request_id };
      else if (error instanceof ApiError) request.current = { id: request_id, sent, hasCrashed: true };
      throw error;
    });
    await updateFrom(created.id, sent, input);
    return created.id;
  };

  return { change, add };
}
