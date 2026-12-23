import { nanoid } from 'nanoid/non-secure';
import { isEmptyish } from 'remeda';
import { useCreateRecipe, useUpdateRecipe, type RecipeDTO } from '@/data/recipes';
import { ApiError } from '@/lib/errors';
import { changedFields, recipeInput, type RecipeDraft } from '@/lib/recipe-draft';

/** The server has answered that nothing is saved. After a lost connection or a 502 to 504 that is not known. */
const isRefused = (error: unknown) => error instanceof ApiError && error.status <= 500;

/** Saves what was written, without its photo. */
export function useSaveRecipe() {
  const { mutateAsync: create } = useCreateRecipe();
  const { mutateAsync: update } = useUpdateRecipe();

  const change = async (id: number, base: RecipeDraft, draft: RecipeDraft) => {
    const changes = changedFields(recipeInput(base), recipeInput(draft));
    if (!isEmptyish(changes)) await update({ id, ...changes });
    return id;
  };

  /**
   * `keep` writes the request to the phone before it is sent. When its answer was lost, the next try sends exactly the
   * same again, and only then what was changed since: the server returns the recipe it has without reading the rest.
   */
  const add = async (draft: RecipeDraft, keep: (request: RecipeDraft['request']) => Promise<unknown>) => {
    const input = recipeInput(draft);
    const { id: request_id, sent = input } = draft.request ?? { id: nanoid() };
    await keep({ id: request_id, sent });
    let created: RecipeDTO;
    try {
      created = await create({ ...sent, request_id });
    } catch (error) {
      if (isRefused(error)) await keep({ id: request_id });
      throw error;
    }
    const later = changedFields(sent, input);
    if (!isEmptyish(later)) await update({ id: created.id, ...later });
    return created.id;
  };

  return { change, add };
}
