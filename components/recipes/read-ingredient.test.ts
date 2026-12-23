/// <reference types="jest" />
import { readIngredient, type WrittenMeasures } from '@/components/recipes/read-ingredient';

const measures: WrittenMeasures = [
  ['g', 'g'], ['ml', 'ml'], ['sztuki', 'szt.'], ['szt.', 'szt.'],
  ['łyżka', 'łyżka'], ['łyżki', 'łyżka'], ['łyżek', 'łyżka'], ['łyżeczka', 'łyżeczka'], ['łyżeczki', 'łyżeczka'],
  ['szczypta', 'szczypta'], ['pęczek', 'pęczek'], ['cloves', 'ząbek'], ['clove', 'ząbek'], ['pinch', 'szczypta'],
];
const read = (text: string) => {
  const { name, quantity, unit } = readIngredient(text, measures);
  return [name, quantity, unit];
};

it.each([
  ['masło', ['masło', null, null]],
  ['masło 200 g', ['masło', 200, 'g']],
  ['masło 200g', ['masło', 200, 'g']],
  ['ser żółty 1,5 łyżki', ['ser żółty', 1.5, 'łyżka']],
  ['jajka 2', ['jajka', 2, null]],
  ['jajka 2 szt', ['jajka', 2, 'szt.']],
  ['masło 2 ły', ['masło', 2, 'łyżka']],
  ['2 lyzki masła', ['masła', 2, 'łyżka']],
  ['1/2 łyżeczki soli', ['soli', 0.5, 'łyżeczka']],
  ['3 jajka', ['jajka', 3, null]],
  ['200g mąki', ['mąki', 200, 'g']],
  ['szczypta soli', ['soli', 1, 'szczypta']],
  ['pęczek natki pietruszki', ['natki pietruszki', 1, 'pęczek']],
  ['a pinch of salt', ['salt', 1, 'szczypta']],
  ['2 cloves of garlic', ['garlic', 2, 'ząbek']],
  ['clove of garlic', ['garlic', 1, 'ząbek']],
  ['sól do smaku', ['sól', null, 'do smaku']],
  ['salt, to taste', ['salt', null, 'do smaku']],
  ['szczypta soli do smaku', ['soli', 1, 'szczypta']],
])('reads %s', (text, expected) => {
  expect(read(text)).toEqual(expected);
});

it.each(['mleko 3,2%', 'cola 2 zero', '2', 'mąka typ', 'szczypta', 'g mąki', 'do smaku'])('leaves %s as a name', (text) => {
  expect(read(text)).toEqual([text, null, null]);
});
