import { useMemo } from 'react';
import { sortBy, sumBy } from 'remeda';
import type { RecipeDTO } from '@/data/recipes';
import { nameKey } from '@/utils/name-key';

export type FoundRecipe = {
  recipe: RecipeDTO;
  /** Ingredients that match and are not in the name. */
  ingredients: string[];
};

const toWords = (text: string) => nameKey(text).split(/[\s,()/-]+/).filter(Boolean);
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

/** Finds recipes by the beginnings of words in their names and ingredients. Only when nothing fits, it forgives typos in names. */
export function createRecipeSearch(recipes: RecipeDTO[]) {
  const entries = recipes.map((recipe) => ({
    recipe,
    words: toWords(recipe.name),
    ingredients: recipe.ingredients.map(({ label, product }) => ({
      name: label ?? product.name,
      words: toWords(`${label ?? ''} ${product.name}`),
    })),
  }));

  return (query: string): FoundRecipe[] => {
    const tokens = toWords(query);
    const found = entries.flatMap(({ recipe, words, ingredients }) => {
      const others = tokens.filter((token) => !startsAWord(words, token));
      if (!others.every((token) => ingredients.some((ingredient) => startsAWord(ingredient.words, token)))) return [];
      const names = ingredients.filter((ingredient) => others.some((token) => startsAWord(ingredient.words, token)));
      const rank = others.length ? 2 : words[0]?.startsWith(tokens[0] ?? '') ? 0 : 1;
      return { recipe, rank, ingredients: [...new Set(names.map(({ name }) => name))] };
    });
    if (found.length) return sortBy(found, ({ rank }) => rank);
    const similar = entries.map(({ recipe, words }) => ({
      recipe,
      ingredients: [],
      distance: sumBy(tokens, (token) => Math.min(...words.map((word) => typos(token, word)))),
    }));
    return sortBy(similar.filter(({ distance }) => distance < Infinity), ({ distance }) => distance);
  };
}

/** Making the index takes much longer than searching in it, so it changes only with the recipes. */
export const useRecipeSearch = (recipes: RecipeDTO[]) => useMemo(() => createRecipeSearch(recipes), [recipes]);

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
