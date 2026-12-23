/// <reference types="jest" />
import { readProduct } from '@/components/products/use-written-product';
import type { CatalogDTO, ProductDTO } from '@/data/products';
import { createProductSearch } from '@/utils/product-search';

const entry = (id: string, pl: string, en: string, synonimy_pl: string[] = []) => ({ id, pl, en, dzial: 'inne', baza: 'g', synonimy_pl, synonimy_en: [] });
const own = (id: number, name: string, catalog_id: string) => ({ id, name, names: [name], aisle: 'inne', unit: 'g', pack_size: null, catalog_id }) as unknown as ProductDTO;
const { search } = createProductSearch({
  products: [own(1, 'Milk', 'mleko'), own(2, 'Honey', 'miod')],
  catalog: {
    produkty: [
      entry('mleko', 'Mleko', 'Milk', ['mleko 2%']), entry('miod', 'Miód', 'Honey'), entry('jajka', 'Jajka', 'Eggs'),
      entry('maka', 'Mąka pszenna', 'Plain flour', ['mąka typ 500']), entry('smietana', 'Śmietana 18%', 'Sour cream'),
      entry('sol', 'Sól', 'Salt'), entry('sola', 'Sola', 'Sole'), entry('szpinak', 'Szpinak', 'Spinach'), entry('koperek', 'Koperek', 'Dill'),
      entry('czosnek', 'Czosnek', 'Garlic', ['ząbek czosnku']), entry('piers', 'Pierś z kurczaka', 'Chicken breast', ['filet z kurczaka']),
      entry('kurczak', 'Kurczak cały', 'Whole chicken', ['kurczak']), entry('pomidory', 'Pomidory w puszce', 'Canned tomatoes'),
      entry('pomidor', 'Pomidor', 'Tomato'), entry('pepperoni', 'Pepperoni', 'Pepperoni'), entry('pieprz', 'Pieprz czarny', 'Black pepper', ['pieprz']),
    ],
  } as unknown as CatalogDTO,
  language: 'pl',
});
const measures: [string, string][] = [
  ['l', 'l'], ['g', 'g'], ['łyżki', 'łyżka'], ['szczypta', 'szczypta'], ['pinch', 'szczypta'], ['garść', 'garść'], ['pęczek', 'pęczek'],
  ['ząbek', 'ząbek'], ['cloves', 'ząbek'], ['pierś', 'pierś'], ['filet', 'filet'], ['filety', 'filet'], ['puszka', 'puszka'], ['can', 'puszka'],
];

it.each([
  ['mleko 2 l', 'Milk', 2, 'l'],
  ['mleko 2', 'Milk', 2, null],
  ['mleko', 'Milk', null, null],
  ['mleko 2%', 'Milk', null, null],
  ['2 łyżki miodu', 'Honey', 2, 'łyżka'],
  ['jajka 30', 'Jajka', 30, null],
  ['mąka typ 500', 'Mąka pszenna', null, null],
  // The same as in `backend/app/services/recipe_import/ingredients.rb`.
  ['szczypta soli', 'Sól', 1, 'szczypta'],
  ['garść szpinaku', 'Szpinak', 1, 'garść'],
  ['pęczek koperku', 'Koperek', 1, 'pęczek'],
  ['sól do smaku', 'Sól', null, 'do smaku'],
  ['pinch of pepper', 'Pieprz czarny', 1, 'szczypta'],
  ['2 cloves of garlic', 'Czosnek', 2, 'ząbek'],
  ['ząbek czosnku', 'Czosnek', 1, 'ząbek'],
  ['pierś z kurczaka', 'Pierś z kurczaka', 1, 'pierś'],
  ['2 filety z kurczaka', 'Pierś z kurczaka', 2, 'filet'],
  ['puszka pomidorów', 'Pomidory w puszce', 1, 'puszka'],
])('reads %s as %s', (text, name, quantity, unit) => {
  const read = readProduct(text, measures, search);
  expect({ taken: read.taken?.name, quantity: read.quantity, unit: read.unit, created: read.created }).toEqual({ taken: name, quantity, unit, created: null });
});

it('finds a name with a number in it', () => {
  const read = readProduct('śmietana 18', measures, search);
  expect(read.quantity).toBeNull();
  expect(read.found.options[0].name).toBe('Śmietana 18%');
});

it('offers something new without its amount', () => {
  expect(readProduct('krem babci 2', measures, search)).toMatchObject({ quantity: 2, created: { id: null, name: 'krem babci' } });
  expect(readProduct('szczypta sumaku', measures, search)).toMatchObject({ quantity: 1, unit: 'szczypta', created: { id: null, name: 'sumaku' } });
});

it.each(['pierś z kurcz', 'can opener'])('leaves %s as a name', (text) => {
  expect(readProduct(text, measures, search)).toMatchObject({ name: text, quantity: null, unit: null, created: { name: text } });
});
