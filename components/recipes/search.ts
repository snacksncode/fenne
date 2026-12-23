import { useMemo } from 'react';
import { isDefined, sortBy, sumBy, unique } from 'remeda';
import { useCatalog, useProducts, type CatalogDTO, type ProductDTO } from '@/data/products';
import type { RecipeDTO } from '@/data/recipes';
import { nameKey } from '@/utils/name-key';

export type FoundRecipe = {
  recipe: RecipeDTO;
  /** What it was found by, when the name is not enough. */
  ingredients: string[];
};

const toWords = (text: string) =>
  nameKey(text)
    .split(/[\s,()/-]+/)
    .filter(Boolean);
const startsAWord = (words: string[], token: string) => words.some((word) => word.startsWith(token));

/** Spelled as it sounds, so that "lazania" is close to "lasagne". */
const toSound = (word: string) => word.replace(/z/g, 's').replace(/gn/g, 'n');

/** How many letters are wrong, missing or added in a beginning of the word. Infinite when it is another word. */
function typos(written: string, name: string) {
  const [token, word] = [toSound(written), toSound(name)];
  const most = written.length < 4 ? 0 : written.length < 7 ? 1 : 2;
  if (token[0] !== word[0]) return Infinity;
  let row = Array.from({ length: word.length + 1 }, (_, index) => index);
  for (const [index, letter] of Array.from(token).entries()) {
    const next = [index + 1];
    for (let i = 0; i < word.length; i++) {
      next.push(Math.min(row[i] + (word[i] === letter ? 0 : 1), row[i + 1] + 1, next[i] + 1));
    }
    row = next;
  }
  const fewest = Math.min(...row);
  return fewest > most ? Infinity : fewest;
}

/** The first one or two letters fit almost every recipe, and drawing all of them would keep the next letters waiting. */
const FEW_LETTERS = 2;
const MOST_FOR_FEW = 20;

/** Nothing when the phone does not have them yet. */
type Known = { products?: ProductDTO[]; catalog?: CatalogDTO };

/**
 * Finds recipes by the beginnings of words in their names and ingredients. An ingredient also has the main names of its
 * product in the catalogue, so "masło" finds a household's "Butter". Only when nothing fits, it forgives typos in names.
 */
export function createRecipeSearch(recipes: RecipeDTO[], { products, catalog }: Known = {}) {
  const catalogued = new Map(catalog?.produkty.map((entry) => [entry.id, [entry.pl, entry.en]]));
  const otherNames = new Map(products?.map(({ id, catalog_id }) => [id, catalogued.get(catalog_id ?? '') ?? []]));
  const entries = recipes.map((recipe) => ({
    recipe,
    words: toWords(recipe.name),
    ingredients: recipe.ingredients
      .flatMap(({ label, product }) => [...(label ? [label] : []), product.name, ...(otherNames.get(product.id) ?? [])])
      .map((name) => ({ name, words: toWords(name) })),
  }));

  return (query: string): FoundRecipe[] => {
    const tokens = toWords(query);
    const found = entries.flatMap(({ recipe, words, ingredients }) => {
      const others = tokens.filter((token) => !startsAWord(words, token));
      const names = others.map((token) => ingredients.find((ingredient) => startsAWord(ingredient.words, token))?.name);
      if (!names.every(isDefined)) return [];
      const rank = others.length ? 2 : words[0]?.startsWith(tokens[0] ?? '') ? 0 : 1;
      return { recipe, rank, ingredients: unique(names) };
    });
    const letters = tokens.join('').length;
    const most = letters > 0 && letters <= FEW_LETTERS ? MOST_FOR_FEW : found.length;
    if (found.length) return sortBy(found, ({ rank }) => rank).slice(0, most);
    const similar = entries.map(({ recipe, words }) => ({
      recipe,
      ingredients: [],
      distance: sumBy(tokens, (token) => Math.min(...words.map((word) => typos(token, word)))),
    }));
    return sortBy(
      similar.filter(({ distance }) => distance < Infinity),
      ({ distance }) => distance
    );
  };
}

export function useRecipeSearch(recipes: RecipeDTO[]) {
  const { data: products } = useProducts();
  const { data: catalog } = useCatalog();
  // Making the index takes much longer than searching in it.
  return useMemo(() => createRecipeSearch(recipes, { products, catalog }), [recipes, products, catalog]);
}

/** Cuts a text into parts, so that the ones that match the query can stand out. */
export function matchingParts(text: string, query: string) {
  const letters = Array.from(text);
  const plain = letters.map((letter) => nameKey(letter) || ' ');
  const tokens = toWords(query);
  const parts: { text: string; isMatch: boolean }[] = [];
  let matchEnd = 0;
  letters.forEach((letter, index) => {
    const isStart = index === 0 || /[\s,()/-]/.test(plain[index - 1]);
    if (isStart) {
      const rest = plain.slice(index).join('');
      const lengths = tokens.filter((token) => rest.startsWith(token)).map((token) => token.length);
      matchEnd = Math.max(matchEnd, index + Math.max(0, ...lengths));
    }
    const isMatch = index < matchEnd;
    const last = parts.at(-1);
    if (last?.isMatch === isMatch) last.text += letter;
    else parts.push({ text: letter, isMatch });
  });
  return parts;
}
