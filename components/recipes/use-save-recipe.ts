import { nanoid } from 'nanoid/non-secure';
import { isEmptyish } from 'remeda';
import { useCreateRecipe, useUpdateRecipe, type RecipeDTO } from '@/data/recipes';
import { ApiError } from '@/lib/errors';
import { changedFields, recipeInput, type RecipeDraft } from '@/lib/recipe-draft';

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
   * After a crash it sends what is there now, because the first version could crash the server every time.
   */
  const add = async (draft: RecipeDraft, keep: (request: RecipeDraft['request']) => Promise<unknown>) => {
    const input = recipeInput(draft);
    const { id: request_id, sent = input, hasCrashed } = draft.request ?? { id: nanoid() };
    await keep({ id: request_id, sent, hasCrashed });
    let created: RecipeDTO;
    try {
      created = await create({ ...(hasCrashed ? input : sent), request_id });
    } catch (error) {
      if (error instanceof ApiError) {
        // A refused one is not saved for sure. One that crashed may be.
        await keep(error.status < 500 ? { id: request_id } : { id: request_id, sent, hasCrashed: true });
      }
      throw error;
    }
    const later = changedFields(sent, input);
    if (!isEmptyish(later)) await update({ id: created.id, ...later });
    return created.id;
  };

  return { change, add };
}
