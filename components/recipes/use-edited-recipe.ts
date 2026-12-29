import { useState } from 'react';
import { type EditedIngredient, type EditedRecipe, hasChanges, type IngredientHeading, toDraft, toEdited, withKeys } from '@/components/recipes/edited-recipe';
import { type Suggestion, useIngredientWords } from '@/components/recipes/written-ingredient';
import type { DraftIngredient, RecipeDraft } from '@/lib/recipe-draft';
import type { EditedPart } from '@/lib/recipe-writing';

/** What is in the form and every way to change it. `original` is what it is compared with, `opened` may have changes from before. */
export function useEditedRecipe(original: RecipeDraft, opened: RecipeDraft) {
  const words = useIngredientWords();
  const [form, setForm] = useState(() => toEdited(opened));
  const adding = form.adding ?? '';

  const withOne = (now: EditedRecipe, ingredient: DraftIngredient): EditedRecipe => ({ ...now, adding: '', ingredients: [...now.ingredients, ...withKeys([ingredient])] });
  /** An amount alone waits in the field for its name. */
  const withAdded = (now: EditedRecipe): EditedRecipe => {
    const [best] = words.suggest(now.adding ?? '');
    return best ? withOne(now, best.ingredient) : now;
  };
  const draftFrom = (edited: EditedRecipe) => toDraft(edited, original);
  const draft = draftFrom(form);

  return {
    form,
    draft,
    isChanged: hasChanges(original, draft),
    /** The ingredient that is still being written, and what it can be. The best one is first. */
    adding,
    suggestions: words.suggest(adding),
    change: (changes: Partial<EditedRecipe>) => setForm((now) => ({ ...now, ...changes })),
    changeIngredient: (key: string, next: Partial<EditedIngredient> | Pick<IngredientHeading, 'heading'>) =>
      setForm((now) => ({ ...now, ingredients: now.ingredients.map((one) => (one.key === key ? { ...one, ...next } : one)) })),
    changeWritten: (next: (written: EditedPart[]) => EditedPart[]) => setForm((now) => (now.written ? { ...now, written: next(now.written) } : now)),
    addWritten: () => setForm(withAdded),
    addSuggested: ({ ingredient }: Suggestion) => setForm((now) => withOne(now, ingredient)),
    /** The draft to be saved, also with the ingredient that is still being written. */
    finish: () => {
      const all = withAdded(form);
      setForm(all);
      return { ...draftFrom(all), adding: undefined };
    },
  };
}
