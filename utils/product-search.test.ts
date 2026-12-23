/// <reference types="jest" />
import type { CatalogDTO, ProductDTO as Product } from '@/data/products';
import { createProductSearch } from './product-search';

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
    expect(names(products, 'kurcz')).toEqual(['Pierś z kurczaka', 'Kurczak']);
    // Never chosen is after chosen, unless it is exactly what was written.
    const english = [own(1, 'Chicken', 'kurczak-caly'), own(2, 'Chicken Breast', 'piers-z-kurczaka', 17), own(3, 'Red Chicken Curry', null, 1)];
    expect(names(english, 'kurcz')).toEqual(['Chicken Breast', 'Chicken']);
    expect(names(english, 'chick')).toEqual(['Chicken Breast', 'Red Chicken Curry', 'Chicken']);
    expect(names(english, 'chicken')).toEqual(['Chicken', 'Chicken Breast', 'Red Chicken Curry']);
    expect(names([own(1, 'Pieprz czarny', 'pieprz-czarny', 1), own(2, 'Papryka', 'papryka')], 'pepper')).toEqual(['Pieprz czarny', 'Papryka']);
    expect(names([own(1, 'Masło orzechowe', 'maslo-orzechowe', 3)], 'masło')).toEqual(['masło', 'Masło orzechowe']);
  });

  it('finds a translated product by both languages', () => {
    const milk = own(1, 'masło', 'maslo', 3);
    for (const query of ['mas', 'but', 'butter', 'kostka masła']) expect(names([milk], query)[0]).toBe('masło');
    expect(names([{ ...milk, name: 'butter', names: ['butter'] }], 'masło', 'en')[0]).toBe('butter');
  });

  it('puts a name that begins with the query before one that has it further on, but what was chosen before what is not at home', () => {
    expect(names([own(1, 'Pierś z kurczaka', 'piers-z-kurczaka', 9)], 'kurcz')).toEqual(['Pierś z kurczaka', 'kurczak cały']);
    expect(names([own(1, 'Pierś z kurczaka', 'piers-z-kurczaka')], 'kurcz')).toEqual(['kurczak cały', 'Pierś z kurczaka']);
    expect(names([own(1, 'Serek wiejski', null), own(2, 'Ser żółty', null), own(3, 'Zupa serowa', null)], 'ser')).toEqual([
      'Ser żółty', 'Serek wiejski', 'Zupa serowa',
    ]);
    expect(names([own(1, 'Serek wiejski', null), own(2, 'Ser żółty', null, 1), own(3, 'Zupa serowa', null, 5)], 'ser')).toEqual([
      'Zupa serowa', 'Ser żółty', 'Serek wiejski',
    ]);
  });

  it('looks into names of the catalogue that cannot be seen only when nothing else fits', () => {
    const products = [own(1, 'Kurczak', 'kurczak-caly', 2), own(2, 'Chipsy', null)];
    expect(names(products, 'chi')).toEqual(['Chipsy']);
    expect(names(products, 'chic')).toEqual(['Kurczak', 'pierś z kurczaka']);
    // The names of the household stay, at the end.
    expect(names([own(1, 'Babcine', null, 9, { names: ['Babcine', 'Papka'] })], 'pap')).toEqual(['papryka', 'papier toaletowy', 'Babcine']);
  });

  describe('a household with English names that writes in Polish', () => {
    const dairy = {
      produkty: [
        entry('mleko', 'Mleko', 'Milk', ['mleko UHT'], ['whole milk']),
        entry('mleko-kozie', 'Mleko kozie', 'Goat milk'),
        entry('miod', 'Miód', 'Honey', ['miodek']),
        entry('piers', 'Pierś z kurczaka', 'Chicken breast'),
        entry('kurczak-pieczony', 'Kurczak pieczony', 'Roast chicken'),
        entry('sledz', 'Śledź', 'Herring'),
        entry('herbata', 'Herbata', 'Tea'),
        entry('maka', 'Mąka pszenna', 'Plain flour', ['mąka']),
        entry('mak', 'Mak niebieski', 'Poppy seeds', ['mak']),
      ],
    } as unknown as CatalogDTO;
    const products = [own(1, 'Milk', 'mleko'), own(2, 'Honey', 'miod'), own(3, 'Chicken Breast', 'piers')];
    const search = (query: string, more: Product[] = [], language = 'pl') => {
      const { options, foundBy, typed, meant, isNew } = createProductSearch({ products: [...products, ...more], catalog: dairy, language }).search(query);
      return { names: options.map(({ name }) => name), foundBy: options.map((option) => foundBy.get(option)), typed, meant, isNew };
    };

    it('finds its own products by the main name of the catalogue, before those it does not have', () => {
      expect(search('mlek')).toMatchObject({ names: ['Milk', 'Mleko kozie'], foundBy: ['Mleko', undefined] });
      expect(search('mlek', [], 'en').names[0]).toBe('Milk');
      expect(search('kurcz')).toMatchObject({ names: ['Kurczak pieczony', 'Chicken Breast'], foundBy: [undefined, 'Pierś z kurczaka'] });
      expect(search('milk')).toMatchObject({ names: ['Milk'], foundBy: [undefined] });
    });

    it('says by which name it was found, the main one first', () => {
      const eggs = { produkty: [entry('jajka', 'Jajka', 'Eggs', ['jaja'])] } as unknown as CatalogDTO;
      const { options, foundBy } = createProductSearch({ products: [own(1, 'Eggs', 'jajka', 3)], catalog: eggs, language: 'pl' }).search('jaj');
      expect(foundBy.get(options[0])).toBe('Jajka');
    });

    it('does not take a herring for tea', () => {
      expect(search('her').names).toEqual(['Herbata']);
      expect(search('herr')).toMatchObject({ names: ['Śledź'], foundBy: ['Herring'] });
      expect(search('her', [own(4, 'Herbata', 'herbata'), own(5, 'Śledź', 'sledz', 9)]).names).toEqual(['Herbata', 'Śledź']);
    });

    it('knows other forms of a name', () => {
      expect(search('miodu')).toMatchObject({ names: ['Honey'], foundBy: ['Miód'], meant: { id: 2 }, isNew: true });
      expect(search('mąki pszennej')).toMatchObject({ names: ['Mąka pszenna'], meant: { name: 'Mąka pszenna' } });
      expect(search('mąki').names[0]).toBe('Mąka pszenna');
      expect(search('piersi z kurczaka').names[0]).toBe('Chicken Breast');
      expect(search('miodu babci')).toMatchObject({ names: [], meant: null, isNew: true });
    });
  });

  describe('takes the ordinary product of an everyday word', () => {
    const everyday = {
      produkty: [
        entry('jajka', 'Jajka', 'Eggs', ['jajko', 'jaja', 'żółtka'], ['egg', 'egg yolks']),
        entry('makaron', 'Makaron', 'Pasta', ['cute pasta'], ['short pasta']),
        entry('sos', 'Sos do makaronu', 'Pasta sauce'),
        entry('cytryna', 'Cytryna', 'Lemon'),
        entry('marchew', 'Marchew', 'Carrot', ['marchewka']),
        entry('mini', 'Mini marchewki', 'Baby carrots'),
        entry('herbata', 'Herbata czarna', 'Black tea', ['herbata'], ['tea']),
        entry('sciereczka', 'Ściereczka', 'Tea towel'),
        entry('sol', 'Sól', 'Salt'),
        entry('sola', 'Sola', 'Sole'),
      ],
    } as unknown as CatalogDTO;
    // By name, as the server gives them, and the odd ones were chosen more often.
    const products = [
      own(1, 'Cute pasta', 'makaron', 9), own(2, 'Egg yolks', 'jajka', 9), own(3, 'Eggs', 'jajka'),
      own(4, 'Lemon Juice', 'cytryna', 9), own(5, 'Lemon', 'cytryna'), own(6, 'Pasta', 'makaron'),
    ];
    const best = (query: string, of = products, language = 'pl') => {
      const { options, typed, meant, isNew } = createProductSearch({ products: of, catalog: everyday, language }).search(query);
      return { first: options[0]?.name, meant: meant?.name, typed: isNew ? null : typed?.name };
    };

    it.each([
      ['jajka', 'Eggs'], ['jajko', 'Eggs'], ['makaron', 'Pasta'], ['cytryna', 'Lemon'], ['lemon', 'Lemon'], ['eggs', 'Eggs'],
    ])('of the household: %s', (query, name) => expect(best(query)).toEqual({ first: name, meant: name, typed: name }));

    it.each([['jajek', 'Eggs'], ['makaronu', 'Pasta'], ['cytryny', 'Lemon'], ['soli', 'Sól']])('in another form: %s', (query, name) =>
      expect(best(query)).toEqual({ first: name, meant: name, typed: null }));

    it.each([['jajka', 'Jajka'], ['makaron', 'Makaron'], ['marchewka', 'Marchew'], ['marchewki', 'Marchew']])('of the catalogue: %s', (query, name) =>
      expect(best(query, [])).toMatchObject({ first: name, meant: name }));

    it('in English', () => {
      expect(best('tea', [], 'en').first).toBe('Black tea');
      expect(best('carrots', [], 'en').first).toBe('Carrot');
    });

    it('but still the odd one by its own name', () => {
      expect(best('cute pasta').first).toBe('Cute pasta');
      expect(best('egg yolks').first).toBe('Egg yolks');
    });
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
