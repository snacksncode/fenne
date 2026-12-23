import type { RecipeDTO } from '@/data/recipes';

/** `letter` is `''` for the ones that share it with the recipe above. A short list has none. */
export type Entry = { recipe: RecipeDTO; letter?: string };

/** Fewer recipes than this are easy to look through without letters. */
const MANY = 15;

/** By name. The first one with each letter has it, when there are many. */
export function byLetter(recipes: RecipeDTO[], language: string): Entry[] {
  const letterOf = ({ name }: RecipeDTO) => {
    const first = name.trim().charAt(0).toLocaleUpperCase(language);
    return /\p{L}/u.test(first) ? first : '#';
  };
  const sorted = [...recipes].sort(
    (one, other) =>
      Number(letterOf(one) === '#') - Number(letterOf(other) === '#') ||
      one.name.trim().localeCompare(other.name.trim(), language)
  );
  if (sorted.length < MANY) return sorted.map((recipe) => ({ recipe }));
  return sorted.map((recipe, index) => {
    const letter = letterOf(recipe);
    const isShared = index > 0 && letterOf(sorted[index - 1]) === letter;
    return { recipe, letter: isShared ? '' : letter };
  });
}
