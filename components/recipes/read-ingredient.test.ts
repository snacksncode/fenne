/// <reference types="jest" />
import { changeLanguage, t } from 'i18next';
import { createAmounts } from '@/components/products/amounts';
import { measureOf } from '@/components/recipes/measure-words';
import '@/i18n';
import { readIngredient } from '@/components/recipes/read-ingredient';

const read = (text: string) => {
  const { name, quantity, unit } = readIngredient(text);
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
  ['3 jajka', ['jajka', 3, 'szt.']],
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

// The examples of `backend/test/lib/fenne/ingredient_parser_test.rb`.
it.each([
  ['1,5 kg mąki', 1.5], ['1.5 kg mąki', 1.5], ['½ kg mąki', 0.5], ['1 ½ kg mąki', 1.5], ['1 i 1/2 kg mąki', 1.5], ['1 i pół kg mąki', 1.5],
  ['półtora kg mąki', 1.5], ['half a cup of flour', 0.5], ['⅓ cup flour', 0.333], ['dwie szklanki mąki', 2], ['two cups flour', 2],
  ['2-3 cebule', 3], ['2 – 3 cebule', 3], ['2 do 3 cebule', 3], ['2 lub 3 cebule', 3], ['2 to 3 onions', 3], ['2 or 3 onions', 3],
  // Not in the server's tests.
  ['półtorej łyżki cukru', 1.5], ['ćwierć szklanki mleka', 0.25], ['a quarter of onion', 0.25], ['pięć jajek', 5], ['dziesięć jajek', 10],
])('counts %s', (text, quantity) => {
  expect(readIngredient(text).quantity).toBe(quantity);
});

it.each([
  ['mąka pszenna - 500 g', ['mąka pszenna', 500, 'g']],
  ['mąka pszenna, 500 g', ['mąka pszenna', 500, 'g']],
  ['mąka pszenna 500g', ['mąka pszenna', 500, 'g']],
  ['mąka pszenna: 2 szklanki', ['mąka pszenna', 2, 'szklanka']],
  ['mąka typ 500 - 300 g', ['mąka typ 500', 300, 'g']],
  ['śmietana 18% 200 ml', ['śmietana 18%', 200, 'ml']],
  ['2 piersi z kurczaka', ['kurczaka', 2, 'pierś']],
  ['4 cloves', ['cloves', 4, 'szt.']],
  ['2 garlic cloves', ['garlic', 2, 'ząbek']],
  ['duża garść szpinaku', ['szpinaku', 1, 'garść']],
  ['2 fl oz of milk', ['milk', 2, 'fl oz']],
  ['piec do pizzy', ['piec do pizzy', null, null]],
])('reads %s as the server does', (text, expected) => {
  expect(read(text)).toEqual(expected);
});

it('knows every measure that the app itself writes', async () => {
  for (const language of ['pl', 'en'] as const) {
    await changeLanguage(language);
    const { measure } = createAmounts(t, language);
    for (const id of ['g', 'dag', 'kg', 'ml', 'l', 'łyżeczka', 'łyżka', 'szklanka', 'szt.', 'garść', 'pęczek', 'główka', 'ząbek', 'łodyga', 'gałązka',
      'listek', 'laska', 'plaster', 'kawałek', 'pierś', 'filet', 'płat', 'kulka', 'kostka', 'puszka', 'torebka', 'szczypta']) {
      for (const count of [1, 2, 5, 1.5]) expect([id, measureOf(measure(count, id))]).toEqual([id, id]);
    }
  }
});
