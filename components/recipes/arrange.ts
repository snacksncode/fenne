import type { FoundRecipe } from '@/components/recipes/search';
import type { RecipeDTO } from '@/data/recipes';

export type Entry = { type: 'header'; title: string } | { type: 'recipe'; recipe: RecipeDTO };

/** Fewer recipes than this fit on one card. */
const MANY = 15;

/** By name and, when there are many, under their first letters. */
export function byLetter(recipes: RecipeDTO[], language: string): Entry[] {
  const letterOf = ({ name }: RecipeDTO) => {
    const first = name.trim().charAt(0).toLocaleUpperCase(language);
    return /\p{L}/u.test(first) ? first : '#';
  };
  const sorted = [...recipes].sort(
    (one, other) =>
      Number(letterOf(one) === '#') - Number(letterOf(other) === '#') || one.name.trim().localeCompare(other.name.trim(), language)
  );
  let letter = '';
  return sorted.flatMap((recipe): Entry[] => {
    const row: Entry = { type: 'recipe', recipe };
    const title = letterOf(recipe);
    if (sorted.length < MANY || title === letter) return [row];
    letter = title;
    return [{ type: 'header', title }, row];
  });
}

/** Those found by the name first. The ones with a matching ingredient are under `title`. */
export function byMatch(found: FoundRecipe[], title: string): Entry[] {
  const toRow = ({ recipe }: FoundRecipe): Entry => ({ type: 'recipe', recipe });
  const others = found.filter(({ ingredients }) => ingredients.length);
  return [
    ...found.filter(({ ingredients }) => !ingredients.length).map(toRow),
    ...(others.length ? [{ type: 'header' as const, title }, ...others.map(toRow)] : []),
  ];
}
