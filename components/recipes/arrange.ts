import type { RecipeDTO } from '@/data/recipes';

/** `letter` is `''` for the ones that share it with the recipe above. */
export type Entry = { recipe: RecipeDTO; letter: string };

/**
 * From this many recipes on, there is a space between letters. The names of fewer stand in the same column, so that they
 * do not move when they replace the skeleton, which cannot know how many there will be.
 */
export const MANY = 15;

/** By name. The first one with each letter has it. */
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
  return sorted.map((recipe, index) => {
    const letter = letterOf(recipe);
    const isShared = index > 0 && letterOf(sorted[index - 1]) === letter;
    return { recipe, letter: isShared ? '' : letter };
  });
}
