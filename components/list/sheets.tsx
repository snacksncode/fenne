import { AmountSheet } from '@/components/list/amount-sheet';
import { ItemSheet } from '@/components/list/item-sheet';
import type { ListUnit } from '@/data/list';

declare module '@/lib/sheet-context' {
  interface Sheets {
    /** The result is the row that was bought in part. */
    'list-item': { data: { id: string; name: string }; result: string | undefined };
    'list-amount': { data: { title: string; units: ListUnit[] }; result: { amount: number; unit: ListUnit } };
  }
}

export const listSheets = { 'list-item': ItemSheet, 'list-amount': AmountSheet };
