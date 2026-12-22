import { DaySheet } from '@/components/menu/day-sheet';
import { MealSheet } from '@/components/menu/meal-sheet';
import { SwapSheet } from '@/components/menu/swap-sheet';
import type { MealDTO } from '@/data/meals';

declare module '@/lib/sheet-context' {
  interface Sheets {
    meal: { data: { meal: MealDTO } };
    /** The calendar. The result is the chosen day. */
    'menu-day': { data: { title: string; selected?: string }; result: string };
    /** The result is the meal to change places with. */
    'meal-swap': { data: { meal: MealDTO }; result: MealDTO };
  }
}

export const menuSheets = {
  meal: MealSheet,
  'menu-day': DaySheet,
  'meal-swap': SwapSheet,
};
