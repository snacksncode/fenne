import { nanoid } from 'nanoid/non-secure';
import { useRef } from 'react';
import { isEmptyish, keys, pick } from 'remeda';
import { type RecipeInput, useCreateRecipe, useUpdateRecipe } from '@/data/recipes';
import { ApiError } from '@/lib/errors';
import { changedFields, recipeInput, type RecipeDraft } from '@/lib/recipe-draft';

const isRefused = (error: unknown) => error instanceof ApiError && error.status < 500;

export function useSaveRecipe() {
  const { mutateAsync: create } = useCreateRecipe();
  const { mutateAsync: update } = useUpdateRecipe();
  const request = useRef<{ id: string; sent?: RecipeInput; hasCrashed?: boolean }>(undefined);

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
