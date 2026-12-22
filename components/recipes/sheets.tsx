import { IngredientSheet, type IngredientSheetData } from '@/components/recipes/ingredient-sheet';
import { PhotoSheet } from '@/components/recipes/photo-sheet';
import { PlanSheet } from '@/components/recipes/plan-sheet';
import type { RecipeDTO } from '@/data/recipes';

declare module '@/lib/sheet-context' {
  interface Sheets {
    'recipe-ingredient': { data: IngredientSheetData };
    'recipe-photo': { data: { canDelete: boolean }; result: 'camera' | 'gallery' | 'delete' };
    'recipe-plan': { data: { recipe: RecipeDTO } };
  }
}

export const recipesSheets = {
  'recipe-ingredient': IngredientSheet,
  'recipe-photo': PhotoSheet,
  'recipe-plan': PlanSheet,
};
