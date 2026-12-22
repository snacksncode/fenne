import { AddStockSheet } from '@/components/home/add-sheet';
import { AmountSheet } from '@/components/home/amount-sheet';
import { HomeSearchSheet } from '@/components/home/search-sheet';
import type { HomeItemDTO } from '@/data/home';
import type { ProductDTO } from '@/data/products';

declare module '@/lib/sheet-context' {
  interface Sheets {
    'home-search': object;
    'home-add': object;
    'stock-amount': { data: { product: ProductDTO; item?: HomeItemDTO; purpose: 'fresh' | 'frozen' | 'freeze' } };
  }
}

export const homeSheets = {
  'home-search': HomeSearchSheet,
  'home-add': AddStockSheet,
  'stock-amount': AmountSheet,
};
