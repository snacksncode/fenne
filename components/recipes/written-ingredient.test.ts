import type { CatalogDTO, ProductDTO } from '@/data/products';
import { createProductSearch } from '@/utils/product-search';
import { renamed, suggestionsFor } from './written-ingredient';

jest.mock('@/data/products', () => ({}));

const product = (id: number, name: string, unit: ProductDTO['unit']) => ({ id, name, names: [name], aisle: 'inne', unit, conversions: [], catalog_id: null, picks_count: 1, last_bought_at: null, pack_size: null }) as unknown as ProductDTO;
const { search } = createProductSearch({
  products: [product(1, 'Mleko', 'ml'), product(2, 'Masło', 'g'), product(3, 'Śmietana', 'ml')],
  catalog: { miary: [], produkty: [], dzialy: [], wersja: 1 } as CatalogDTO,
  language: 'pl',
});

it.each([
  ['mleko 500 ml', { product_id: 1, name: 'Mleko', label: null, quantity: 500, unit: 'ml' }],
  ['2 łyżki masła', { product_id: 2, name: 'Masło', label: null, quantity: 2, unit: 'łyżka' }],
  ['mleko', { product_id: 1, name: 'Mleko', label: null, quantity: null, unit: null }],
  ['kardamon', { product_id: null, name: 'Kardamon', label: null, quantity: null, unit: null }],
  ['2 łyżki', null],
  ['2', null],
  [' ', null],
])('reads "%s"', (text, ingredient) => expect(suggestionsFor(text, search)[0]?.ingredient ?? null).toEqual(ingredient));

it('gives a few products, and the first one is what the key takes', () => {
  const names = (text: string) => suggestionsFor(text, search).map(({ ingredient: { name, quantity, unit }, isNew }) => [name, quantity, unit, isNew]);
  expect(names('200 ml m')).toEqual([['Mleko', 200, 'ml', false], ['Masło', 200, 'ml', false], ['M', 200, 'ml', true]]);
  expect(names('mle')).toEqual([['Mleko', null, null, false], ['Mle', null, null, true]]);
});

describe('a changed name', () => {
  const milk = { product_id: 1, name: 'Mleko', label: null };
  it.each([
    ['another known product', 'Śmietana', { product_id: 3, name: 'Śmietana', label: null }],
    ['the same product called in another way', 'Mleko bez laktozy', { product_id: 1, name: 'Mleko', label: 'Mleko bez laktozy' }],
    ['a product that nobody knows', 'syrop klonowy', { product_id: null, name: 'Syrop klonowy', label: null }],
    ['nothing', ' ', milk],
  ])('is %s', (_, text, named) => expect(renamed(milk, text, search)).toEqual(named));
});
