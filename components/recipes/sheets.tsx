import { IngredientSheet } from '@/components/recipes/ingredient-sheet';
import { MealsSheet } from '@/components/recipes/meals-sheet';
import { PhotoSheet } from '@/components/recipes/photo-sheet';
import { PlanSheet } from '@/components/recipes/plan-sheet';
import type { MealCategory, RecipeDTO } from '@/data/recipes';
import type { DraftIngredient } from '@/lib/recipe-draft';

declare module '@/lib/sheet-context' {
  interface Sheets {
    /** The result is the changed ingredient or what else to do with it. */
    'recipe-ingredient': {
      data: { ingredient: DraftIngredient; isNew?: boolean };
      result: DraftIngredient | 'other-product' | 'remove';
    };
    'recipe-meals': { data: { value: MealCategory[]; onChange: (value: MealCategory[]) => void } };
    'recipe-photo': { data: { canDelete: boolean }; result: 'camera' | 'gallery' | 'delete' };
    'recipe-plan': { data: { recipe: RecipeDTO } };
  }
}

export const recipesSheets = {
  'recipe-ingredient': IngredientSheet,
  'recipe-meals': MealsSheet,
  'recipe-photo': PhotoSheet,
  'recipe-plan': PlanSheet,
};
