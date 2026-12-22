import { MealSheet } from '@/components/menu/meal-sheet';
import { MonthSheet } from '@/components/menu/month-sheet';
import { PickSheet } from '@/components/menu/pick-sheet';
import type { MealDTO } from '@/data/meals';

declare module '@/lib/sheet-context' {
  interface Sheets {
    'menu-month': { data: { month: string }; result: string | undefined };
    meal: { data: { meal: MealDTO }; result: 'change' | undefined };
    'meal-pick': { data: { date: string; meal?: MealDTO }; result: 'new-recipe' | undefined };
  }
}

export const menuSheets = {
  'menu-month': MonthSheet,
  meal: MealSheet,
  'meal-pick': PickSheet,
};
