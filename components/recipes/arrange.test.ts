/// <reference types="jest" />
import { byLetter, type Entry } from '@/components/recipes/arrange';
import type { RecipeDTO } from '@/data/recipes';

const recipe = (name: string) => ({ name }) as RecipeDTO;
const shown = (entries: Entry[]) => entries.map(({ recipe, letter }) => (letter ? `${letter}: ${recipe.name}` : recipe.name));

it('puts letters next to the first of many recipes, in the order of the language', () => {
  const others = Array.from({ length: 11 }, (_, index) => recipe(`Zupa ${index + 10}`));
  const entries = shown(byLetter([...others, recipe('śledzie'), recipe('Łazanki'), recipe('Leczo'), recipe('3 sery')], 'pl'));
  expect(entries.slice(0, 5)).toEqual(['L: Leczo', 'Ł: Łazanki', 'Ś: śledzie', 'Z: Zupa 10', 'Zupa 11']);
  expect(entries.at(-1)).toBe('#: 3 sery');
});

it('leaves a few recipes without letters', () => {
  expect(shown(byLetter([recipe('Pizza'), recipe('Leczo')], 'pl'))).toEqual(['Leczo', 'Pizza']);
});
