import { readIngredient } from '@/components/recipes/read-ingredient';
import { useProductIndex } from '@/data/products';
import { nameKey } from '@/utils/name-key';
import type { ProductSearch } from '@/utils/product-search';

/** Nobody writes "flour 500" to have five hundred of them. */
const MANY = 12;
/** What recipes call a thing, when the search would first find something else: a sole, a mackerel or a pepperoni. */
const USUAL: Record<string, string> = { soli: 'sól', pieprzu: 'pieprz', pepper: 'black pepper', mąki: 'mąka', maku: 'mak' };
/** The others also begin names: "kostka toaletowa", "can opener", "head & shoulders". */
const ONLY_MEASURES = ['łyżeczka', 'łyżka', 'szczypta', 'garść', 'pęczek'];

/** "Mleko 2 l" is two litres of milk, but "mąka typ 500" and "śmietana 18" are names. */
export function readProduct(query: string, search: (name: string) => ProductSearch) {
  const read = readIngredient(query);
  const whole = search(query);
  const isKnown = !whole.isNew && !read.measuredName;
  const isNumberInName = read.unit === null && !read.isAmountFirst && (read.quantity ?? 0) > MANY && whole.options.length > 0;
  if ((read.quantity === null && read.unit !== 'do smaku') || isKnown || isNumberInName) return asName(query, whole);

  // "Filet z kurczaka" has a measure in its name, and "pierś z kurcz" is still being written.
  const measured = read.measuredName ? search(read.measuredName) : null;
  const named = search(USUAL[read.name.toLowerCase()] ?? read.name);
  const canned = read.unit === 'puszka' && [`${read.name} w puszce`, `canned ${read.name}`].map(search).find(({ meant }) => meant);
  if (measured && read.isOneMeant && !measured.meant && !canned) {
    const isBeginning = measured.options.some(({ name }) => nameKey(name).startsWith(nameKey(query)));
    const isStarted = named.options.some((option) => startsAWord(`${option.name} ${named.foundBy.get(option) ?? ''}`, read.name));
    const isUnknown = !isStarted && !ONLY_MEASURES.includes(read.unit ?? '');
    if (isBeginning || (!named.meant && (measured.options.length > 0 || isUnknown))) return asName(query, whole);
  }
  const found = canned || (measured?.meant ? measured : named);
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

const startsAWord = (text: string, beginning: string) => ` ${nameKey(text)}`.includes(` ${nameKey(beginning)}`);

const asName = (query: string, whole: ProductSearch) => ({
  name: query.trim(),
  quantity: null,
  unit: null,
  found: whole,
  taken: whole.typed,
  created: whole.isNew ? whole.typed : null,
});

/** A product as it is being written, with an amount or without. */
export function useWrittenProduct(query: string) {
  return readProduct(query, useProductIndex().search);
}
