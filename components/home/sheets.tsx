import { AmountSheet } from '@/components/home/amount-sheet';
import type { HomeItemDTO } from '@/data/home';
import type { ProductDTO } from '@/data/products';

declare module '@/lib/sheet-context' {
  interface Sheets {
    'stock-amount': {
      data: {
        product: Pick<ProductDTO, 'id' | 'name' | 'unit' | 'pack_size'>;
        item?: HomeItemDTO;
        purpose: 'fresh' | 'frozen' | 'freeze';
      };
    };
  }
}

export const homeSheets = { 'stock-amount': AmountSheet };
