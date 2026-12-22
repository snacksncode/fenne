/// <reference types="jest" />
import { byLetter, byMatch, type Entry } from '@/components/recipes/arrange';
import type { RecipeDTO } from '@/data/recipes';

const recipe = (name: string) => ({ name }) as RecipeDTO;
const shown = (entries: Entry[]) => entries.map((entry) => (entry.type === 'header' ? `[${entry.title}]` : entry.recipe.name));

it('puts many recipes under letters in the order of the language', () => {
  const others = Array.from({ length: 11 }, (_, index) => recipe(`Zupa ${index + 10}`));
  const entries = shown(byLetter([...others, recipe('śledzie'), recipe('Łazanki'), recipe('Leczo'), recipe('3 sery')], 'pl'));
  expect(entries.slice(0, 7)).toEqual(['[L]', 'Leczo', '[Ł]', 'Łazanki', '[Ś]', 'śledzie', '[Z]']);
  expect(entries.slice(-2)).toEqual(['[#]', '3 sery']);
});

it('leaves a few recipes on one card', () => {
  expect(shown(byLetter([recipe('Pizza'), recipe('Leczo')], 'pl'))).toEqual(['Leczo', 'Pizza']);
});

it('separates recipes found by an ingredient', () => {
  const found = [{ recipe: recipe('Lasagne'), ingredients: ['Ser'] }, { recipe: recipe('Sernik'), ingredients: [] }];
  expect(shown(byMatch(found, 'Składnik'))).toEqual(['Sernik', '[Składnik]', 'Lasagne']);
  expect(shown(byMatch(found.slice(1), 'Składnik'))).toEqual(['Sernik']);
});
