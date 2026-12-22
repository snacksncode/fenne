import { ConversionSheet } from '@/components/products/conversion-sheet';
import { AisleSheet, NameSheet, PackSheet, ShelfSheet } from '@/components/products/field-sheets';
import { MergeSheet, NamesSheet } from '@/components/products/names-sheets';
import type { ConversionDTO, ProductDTO } from '@/data/products';

declare module '@/lib/sheet-context' {
  interface Sheets {
    'product-name': { data: { product: ProductDTO } };
    'product-aisle': { data: { product: ProductDTO } };
    'product-pack': { data: { product: ProductDTO } };
    'product-shelf': { data: { product: ProductDTO } };
    /** Without a conversion, a new one. */
    'product-conversion': { data: { product: ProductDTO; conversion?: ConversionDTO & { isOwn: boolean } } };
    'product-names': { data: { product: ProductDTO } };
    'product-merge': { data: { product: ProductDTO } };
  }
}

export const productsSheets = {
  'product-name': NameSheet,
  'product-aisle': AisleSheet,
  'product-pack': PackSheet,
  'product-shelf': ShelfSheet,
  'product-conversion': ConversionSheet,
  'product-names': NamesSheet,
  'product-merge': MergeSheet,
};
