import { capitalize, isNonNull, unique } from 'remeda';
import { measureOf } from '@/lib/measure-words';
import { readProduct } from '@/components/products/written-product';
import { type ProductOption, useProductIndex } from '@/data/products';
import type { DraftIngredient } from '@/lib/recipe-draft';
import { nameKey } from '@/utils/name-key';
import type { ProductSearch } from '@/utils/product-search';

type Search = (name: string) => ProductSearch;
type Named = Pick<DraftIngredient, 'product_id' | 'name' | 'label'>;

/** A new product gets its name from here. */
export const chosen = ({ id, name }: ProductOption): Named => ({ product_id: id, name: id === null ? capitalize(name) : name, label: null });

/** What the written words can stand for, with the ingredient that it would be. */
export type Suggestion = { option: ProductOption; ingredient: DraftIngredient; foundBy?: string; isNew: boolean };
const MOST_SUGGESTED = 3;

/** "Mleko 500 ml" or "2 łyżki masła" as an ingredient. The first one is what the key on the keyboard takes. An amount alone, e.g. "2 łyżki", still waits for its name. */
export function suggestionsFor(text: string, search: Search): Suggestion[] {
  const written = text.trim();
  if (!written || /^[\d\s.,/½¼¾-]+$/.test(written)) return [];
  const { name, quantity, unit, taken, created, found } = readProduct(written, search);
  if (!taken || (quantity !== null && taken.id === null && measureOf(name))) return [];
  // As on the List, a known product comes before a new one with the very name, so "mle" is milk.
  const known = unique([created ? found.meant : taken, ...found.options]).filter(isNonNull);
  return [...known.slice(0, MOST_SUGGESTED - (created ? 1 : 0)), ...(created ? [created] : [])].map((option) => ({
    option,
    // "Do smaku" is a unit without a quantity.
    ingredient: { ...chosen(option), quantity, unit: quantity === null ? unit : (unit ?? option.unit) },
    foundBy: found.foundBy.get(option),
    isNew: option === created,
  }));
}

const firstLetters = (name: string) => nameKey(name).split(' ').filter((word) => word.length > 2).map((word) => word.slice(0, 4));

/**
 * What an ingredient becomes when its name is changed. "Śmietana" in the place of "Mleko" is another product, and "Mleko
 * bez laktozy", which nobody knows, is still milk called in the words of this recipe.
 */
export function renamed({ product_id, name, label }: Named, text: string, search: Search): Named {
  const written = text.trim();
  if (!written || written === (label ?? name).trim()) return { product_id, name, label };
  const { typed, meant, isNew } = search(written);
  const known = isNew ? meant : typed;
  if (known) return { ...chosen(known), label: nameKey(known.name) === nameKey(written) ? null : written };
  const isStill = product_id !== null && firstLetters(name).some((one) => firstLetters(written).includes(one));
  return isStill ? { product_id, name, label: written } : { product_id: null, name: capitalize(written), label: null };
}

export function useIngredientWords() {
  const { search } = useProductIndex();
  return {
    suggest: (text: string) => suggestionsFor(text, search),
    rename: (ingredient: Named, text: string) => renamed(ingredient, text, search),
  };
}
