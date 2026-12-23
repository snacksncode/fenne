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
    ],
  } as unknown as CatalogDTO,
  language: 'pl',
});
const measures: [string, string][] = [['l', 'l'], ['g', 'g'], ['łyżki', 'łyżka']];

it.each([
  ['mleko 2 l', 'Milk', 2, 'l'],
  ['mleko 2', 'Milk', 2, null],
  ['mleko', 'Milk', null, null],
  ['mleko 2%', 'Milk', null, null],
  ['2 łyżki miodu', 'Honey', 2, 'łyżka'],
  ['jajka 30', 'Jajka', 30, null],
  ['mąka typ 500', 'Mąka pszenna', null, null],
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
});
