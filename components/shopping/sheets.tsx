import { DaySheet } from '@/components/shopping/day-sheet';
import { BuySheet, CheckSheet } from '@/components/shopping/item-sheets';

declare module '@/lib/sheet-context' {
  interface Sheets {
    'shopping-day': object;
    'shopping-check': { data: { id: number; frozen: boolean; name: string } };
    'shopping-buy': { data: { id: number; name: string } };
  }
}

export const shoppingSheets = {
  'shopping-day': DaySheet,
  'shopping-check': CheckSheet,
  'shopping-buy': BuySheet,
};
