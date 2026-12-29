import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Keyboard } from 'react-native';
import { type EditedRecipe, toRows, withKeys } from '@/components/recipes/edited-recipe';
import { type ImportedRecipeDTO, useImportRecipe } from '@/data/recipes';
import { haptics } from '@/lib/haptics';
import { hideMessage, showError, showMessage } from '@/lib/message';
import { readNotes } from '@/lib/recipe-notes';
import type { EditedPart } from '@/lib/recipe-writing';

type Content = Pick<EditedRecipe, 'name' | 'ingredients'> & { written: EditedPart[] };

/** A picture as `page-reader.ts` writes it, so that it comes back in the same place. */
const lineOf = ({ kind, text, size }: EditedPart) => (kind === 'picture' ? `<img ${text} ${size?.width}x${size?.height}>` : text.trim());

/**
 * Makes a readable text out of whatever was typed or pasted there, also of a whole recipe. A name and ingredients that are
 * already in the form stay.
 */
export function useArrangeText({ name, ingredients, written }: Content, onChange: (changes: Partial<Content>) => void) {
  const { t } = useTranslation(['recipes', 'errors']);
  const { mutateAsync: importRecipe } = useImportRecipe();
  const [isArranging, setIsArranging] = useState(false);
  const isClosed = useRef(false);
  useEffect(() => {
    isClosed.current = false;
    return () => void (isClosed.current = true);
  }, []);

  const take = (recipe: ImportedRecipeDTO) => {
    const found = readNotes(recipe.notes);
    if (recipe.problem || !found?.length) {
      haptics.refuse();
      return showMessage({ text: t(`import_problem.${recipe.problem ?? 'no_recipe'}`) });
    }
    haptics.done();
    onChange({
      name: name.trim() ? name : (recipe.name ?? ''),
      ingredients: ingredients.length ? ingredients : toRows(recipe.ingredients),
      // The model does not see pictures, so none of them is lost because of it.
      written: [...withKeys(found), ...written.filter(({ kind, text }) => kind === 'picture' && !found.some((one) => one.kind === kind && one.text === text))],
    });
    showMessage({ text: t('arranged'), undo: () => onChange({ name, ingredients, written }) });
  };
  const arrange = async () => {
    if (isArranging) return;
    Keyboard.dismiss();
    hideMessage();
    setIsArranging(true);
    const text = written.map(lineOf).filter(Boolean).join('\n');
    try {
      const recipe = await importRecipe({ text });
      if (isClosed.current) return;
      take(recipe);
    } catch (error) {
      if (isClosed.current) return;
      haptics.refuse();
      showError(error, t);
    }
    setIsArranging(false);
  };
  return { isArranging, arrange };
}
