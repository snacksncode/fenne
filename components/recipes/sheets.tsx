import { IngredientSheet } from '@/components/recipes/ingredient-sheet';
import { PhotoSheet } from '@/components/recipes/photo-sheet';
import { PlanSheet } from '@/components/recipes/plan-sheet';
import type { RecipeDTO } from '@/data/recipes';
import type { DraftIngredient } from '@/lib/recipe-draft';

declare module '@/lib/sheet-context' {
  interface Sheets {
    /** The result is the changed ingredient or what else to do with it. */
    'recipe-ingredient': {
      data: { ingredient: DraftIngredient; isNew?: boolean };
      result: DraftIngredient | 'other-product' | 'remove';
    };
    'recipe-photo': { data: { canDelete: boolean }; result: 'camera' | 'gallery' | 'delete' };
    /** The result says that it was added. */
    'recipe-plan': { data: { recipe: RecipeDTO }; result: true };
  }
}

export const recipesSheets = {
  'recipe-ingredient': IngredientSheet,
  'recipe-photo': PhotoSheet,
  'recipe-plan': PlanSheet,
};
