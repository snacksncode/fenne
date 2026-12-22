import { ConversionSheet } from '@/components/products/conversion-sheet';
import { NameSheet, PackSheet, ShelfSheet } from '@/components/products/field-sheets';
import type { ConversionDTO, ProductDTO } from '@/data/products';

declare module '@/lib/sheet-context' {
  interface Sheets {
    'product-name': { data: { product: ProductDTO } };
    'product-pack': { data: { product: ProductDTO } };
    'product-shelf': { data: { product: ProductDTO } };
    /** Without a conversion, a new one. */
    'product-conversion': { data: { product: ProductDTO; conversion?: ConversionDTO & { isOwn: boolean } } };
  }
}

export const productsSheets = {
  'product-name': NameSheet,
  'product-pack': PackSheet,
  'product-shelf': ShelfSheet,
  'product-conversion': ConversionSheet,
};
