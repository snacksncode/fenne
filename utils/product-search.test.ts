/// <reference types="jest" />
import type { ProductCatalog, ProductDTO } from '@/api/types';
import type { CatalogDTO, ProductDTO as Product } from '@/data/products';
import { createProductCatalogSearch, createProductSearch } from './product-search';

const product = (name: string, basic = false): ProductDTO => ({
  id: name, name, aisle: 'produce', unit: 'count', is_kitchen_basic: basic,
  shape: basic ? 'kitchen_basic' : 'counted', conversions: {},
  reminder_frequency_value: null, reminder_frequency_unit: null,
});
const catalog: ProductCatalog = {
  products: [product('Chicken Breast'), product('Salt', true)],
  suggestions: [
    { id: '1', name: ' chicken breast ', aisle: 'meat' },
    { id: '2', name: 'Chicken Wings', aisle: 'meat' },
  ],
};

it('fuzzily searches products and suggestions, suppressing normalized duplicates', () => {
  const result = createProductCatalogSearch(catalog, 'recipe').search('chiken');
  expect(result.results.map((r) => [r.name, r.type])).toEqual([
    ['Chicken Breast', 'product'], ['Chicken Wings', 'suggestion'],
  ]);
  expect(result.add_available).toBe(true);
});
it('pantry includes only existing tracked products', () => {
  const pantry = createProductCatalogSearch(catalog, 'pantry');
  expect(pantry.search('chiken').results.map((r) => r.name)).toEqual(['Chicken Breast']);
  // Loose matching still returns a weak hit, but never the kitchen basic itself.
  const salt = pantry.search('salt');
  expect(salt.results.map((r) => r.name)).toEqual(['Chicken Breast']);
  expect(salt.add_available).toBe(false);
  expect(createProductCatalogSearch(catalog, 'shopping').search('salt').results[0].name).toBe('Salt');
});
it('exact names block creation but fuzzy matches do not', () => {
  const index = createProductCatalogSearch(catalog, 'recipe');
  expect(index.search(' CHICKEN BREAST ').add_available).toBe(false);
  expect(index.search('CHICKEN WINGS').add_available).toBe(false);
  expect(index.search('chiken').add_available).toBe(true);
});
it('deduplicates before limiting results and prioritizes exact matches', () => {
  const products = Array.from({ length: 15 }, (_, i) => product(`Dragonfruit ${i}`));
  const data: ProductCatalog = { products, suggestions: products.map((p) => ({ ...p })) };
  data.products.push(product('Dragonfruit'));
  const result = createProductCatalogSearch(data, 'shopping').search('dragonfruit');
  expect(result.results).toHaveLength(10);
  expect(result.results[0].name).toBe('Dragonfruit');
  expect(result.results.every((r) => r.type === 'product')).toBe(true);
});
it('blank searches remain idle', () => {
  expect(createProductCatalogSearch(catalog, 'recipe').search('  ')).toEqual({ results: [], add_available: false });
});

it('a prepared catalog keeps context and duplicate-name policy across searches', () => {
  const index = createProductCatalogSearch(catalog, 'recipe');
  expect(index.search('chiken')).toEqual({
    results: [{ ...catalog.products[0], type: 'product' }, { ...catalog.suggestions[1], type: 'suggestion' }],
    add_available: true,
  });
  expect(index.search('CHICKEN WINGS').add_available).toBe(false);
  expect(index.search('')).toEqual({ results: [], add_available: false });
});

describe('V2', () => {
  const entry = (id: string, pl: string, en: string, synonimy_pl: string[] = [], synonimy_en: string[] = []) =>
    ({ id, pl, en, dzial: 'mieso', baza: 'g', synonimy_pl, synonimy_en }) as CatalogDTO['produkty'][number];
  const catalogue = {
    produkty: [
      entry('papryka', 'papryka', 'bell pepper', ['papryka czerwona'], ['red pepper']),
      entry('maslo', 'masło', 'butter', ['kostka masła']),
      entry('maslo-orzechowe', 'masło orzechowe', 'peanut butter'),
      entry('kurczak-caly', 'kurczak cały', 'whole chicken', ['kurczak'], ['chicken']),
      entry('piers-z-kurczaka', 'pierś z kurczaka', 'chicken breast', ['filet z kurczaka']),
      entry('pieprz-czarny', 'pieprz czarny', 'black pepper', ['pieprz']),
      entry('sol', 'sól', 'salt'),
      { ...entry('papier', 'papier toaletowy', 'toilet paper'), dzial: 'higiena', baza: undefined },
    ],
  } as unknown as CatalogDTO;
  const own = (id: number, name: string, catalog_id: string | null, picks_count = 0, more: Partial<Product> = {}) =>
    ({ id, name, names: [name], aisle: 'mieso', unit: 'g', pack_size: null, catalog_id, picks_count, last_bought_at: null, ...more }) as Product;
  const names = (products: Product[], query: string, language = 'pl') =>
    createProductSearch({ products, catalog: catalogue, language }).search(query).options.map(({ name }) => name);

  it('puts first what the household chose most often', () => {
    const products = [own(1, 'Kurczak', 'kurczak-caly', 2), own(2, 'Pierś z kurczaka', 'piers-z-kurczaka', 9), own(3, 'Chipsy', null)];
    expect(names(products, 'chicken')).toEqual(['Kurczak', 'Pierś z kurczaka']);
    expect(names([own(1, 'Pieprz czarny', 'pieprz-czarny', 1), own(2, 'Papryka', 'papryka')], 'pepper')).toEqual(['Pieprz czarny', 'Papryka']);
    expect(names([own(1, 'Masło orzechowe', 'maslo-orzechowe', 3)], 'masło')).toEqual(['Masło orzechowe', 'masło']);
  });

  it('puts a name that begins with the query before one that has it further on, whatever was chosen', () => {
    expect(names([own(1, 'Pierś z kurczaka', 'piers-z-kurczaka', 9)], 'kurcz')).toEqual(['kurczak cały', 'Pierś z kurczaka']);
    expect(names([own(1, 'Serek wiejski', null), own(2, 'Ser żółty', null), own(3, 'Zupa serowa', null, 5)], 'ser')).toEqual([
      'Ser żółty', 'Serek wiejski', 'Zupa serowa',
    ]);
  });

  it('looks into names of the catalogue that cannot be seen only when nothing else fits', () => {
    const products = [own(1, 'Kurczak', 'kurczak-caly', 2), own(2, 'Chipsy', null)];
    expect(names(products, 'chi')).toEqual(['Chipsy']);
    expect(names(products, 'chic')).toEqual(['Kurczak', 'pierś z kurczaka']);
    // The names of the household stay, at the end.
    expect(names([own(1, 'Babcine', null, 9, { names: ['Babcine', 'Papka'] })], 'pap')).toEqual(['papryka', 'papier toaletowy', 'Babcine']);
  });

  it('then the whole name, its beginning and other words', () => {
    expect(names([], 'kurczak')).toEqual(['kurczak cały', 'pierś z kurczaka']);
    expect(names([], 'butter', 'en')).toEqual(['butter', 'peanut butter']);
    expect(names([], 'pap')).toEqual(['papryka', 'papier toaletowy']);
  });

  it('needs no accents and finds every name of a product', () => {
    for (const query of ['mas', 'mąslo', 'MASLO', ' butter ']) expect(names([], query)).toEqual(['masło', 'masło orzechowe']);
    expect(names([own(1, 'Babcine', null, 0, { names: ['Babcine', 'Smalec'] })], 'smal')).toEqual(['Babcine']);
    expect(names([], 'kurczaka pierś')).toEqual(['pierś z kurczaka']);
  });

  it('forgives one typo, but only when nothing else fits', () => {
    for (const query of ['kurcak', 'kruczak', 'kurrczak', 'kuzczak']) expect(names([], query)).toEqual(['kurczak cały', 'pierś z kurczaka']);
    expect(names([own(1, 'Chicken Breast', 'piers-z-kurczaka', 5)], 'salt')).toEqual(['sól']);
    expect(names([], 'xyz')).toEqual([]);
  });

  it('gives what can be saved, each product once', () => {
    const search = createProductSearch({ products: [own(7, 'Masełko', 'maslo', 0, { pack_size: 200 })], catalog: catalogue, language: 'pl' });
    expect(search.search('masło').options[0]).toEqual({ id: 7, name: 'Masełko', aisle: 'mieso', unit: 'g', pack_size: 200 });
    expect(search.search('masło').options.map(({ name }) => name)).toEqual(['Masełko', 'masło orzechowe']);
    expect(search.search('papier').options).toEqual([{ id: null, name: 'papier toaletowy', aisle: 'higiena', unit: 'szt.', pack_size: null }]);
  });

  it('knows whether the written name is new', () => {
    const { search } = createProductSearch({ products: [own(7, 'Mleko', null)], catalog: catalogue, language: 'pl' });
    expect(search('mleko')).toMatchObject({ typed: { id: 7 }, isNew: false });
    expect(search('Butter')).toMatchObject({ typed: { id: null, name: 'masło' }, isNew: false });
    expect(search('  Krem babci ')).toMatchObject({ typed: { id: null, name: 'Krem babci', aisle: 'inne', unit: 'szt.' }, isNew: true });
  });

  it('shows what was bought recently before anything is written', () => {
    const products = [own(1, 'Chleb', null, 9, { last_bought_at: '2026-12-01T10:00:00.000Z' }), own(2, 'Ryż', null, 9),
      own(3, 'Mleko', null, 1, { last_bought_at: '2026-12-04T10:00:00.000Z' })];
    expect(createProductSearch({ products, catalog: catalogue, language: 'pl' }).search(' ')).toMatchObject({
      options: [{ name: 'Mleko' }, { name: 'Chleb' }], typed: null, isNew: false,
    });
  });

  it('works before the catalogue is there', () => {
    expect(createProductSearch({ products: [own(1, 'Mleko', 'mleko')], catalog: undefined, language: 'pl' }).search('mle').options).toHaveLength(1);
  });

  it('answers in under 50 ms with 1500 products and a whole catalogue', () => {
    const products = Array.from({ length: 1500 }, (_, i) => own(i, `Produkt domowy ${i}`, null, i % 7));
    const produkty = Array.from({ length: 1100 }, (_, i) =>
      entry(`p${i}`, `pozycja katalogu ${i}`, `catalogue entry ${i}`, ['pierwszy synonim', `drugi ${i}`], ['first synonym', `second ${i}`]));
    const { search } = createProductSearch({ products, catalog: { produkty } as CatalogDTO, language: 'pl' });
    for (const query of ['p', 'domowy 12', 'kataolgu', 'zupełnie nic takiego']) {
      const start = performance.now();
      search(query);
      expect(performance.now() - start).toBeLessThan(50);
    }
  });
});
