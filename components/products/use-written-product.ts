import { useWrittenMeasures } from '@/components/products/amounts';
import { readIngredient, type WrittenMeasures } from '@/components/recipes/read-ingredient';
import { useProductIndex } from '@/data/products';
import type { ProductSearch } from '@/utils/product-search';

/** Nobody writes "flour 500" to have five hundred of them. */
const MANY = 12;

/** "Mleko 2 l" is two litres of milk, but "mąka typ 500" and "śmietana 18" are names. */
export function readProduct(query: string, measures: WrittenMeasures, search: (name: string) => ProductSearch) {
  const read = readIngredient(query, measures);
  const whole = search(query);
  const isName = !whole.isNew || (read.unit === null && !read.isAmountFirst && (read.quantity ?? 0) > MANY && whole.options.length > 0);
  if (read.quantity === null || isName) {
    return { name: query.trim(), quantity: null, unit: null, found: whole, taken: whole.typed, created: whole.isNew ? whole.typed : null };
  }
  const found = search(read.name);
  const { typed, meant, options, isNew } = found;
  return {
    name: read.name,
    quantity: read.quantity,
    unit: read.unit,
    found,
    /** What the key on the keyboard takes: "2 łyżki masła" means butter and not something new. */
    taken: isNew && read.isAmountFirst ? (meant ?? options[0] ?? typed) : typed,
    /** The new product to offer. */
    created: isNew && !(read.isAmountFirst && meant) ? typed : null,
  };
}

/** A product as it is being written, with an amount or without. */
export function useWrittenProduct(query: string) {
  const measures = useWrittenMeasures();
  return readProduct(query, measures, useProductIndex().search);
}
