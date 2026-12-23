/// <reference types="jest" />
import { createRecipeSearch, matchingParts } from '@/components/recipes/search';
import type { CatalogDTO, ProductDTO } from '@/data/products';
import type { RecipeDTO } from '@/data/recipes';

const recipe = (name: string, ...ingredients: string[]) =>
  ({
    name,
    ingredients: ingredients.map((ingredient) => ({ label: null, product: { name: ingredient } })),
  }) as unknown as RecipeDTO;

const search = createRecipeSearch([
  recipe('Curry z kurczakiem', 'Pierś z kurczaka', 'Mleko kokosowe'),
  recipe('Lasagne', 'Makaron', 'Ser żółty'),
  recipe('Naleśniki', 'Mąka', 'Mleko'),
  recipe('Krewetki z czosnkiem', 'Krewetki'),
  recipe('Sernik', 'Twaróg'),
]);
const names = (query: string) => search(query).map((found) => found.recipe.name);

it('finds names first and then ingredients', () => {
  expect(names('ser')).toEqual(['Sernik', 'Lasagne']);
  expect(search('mleko').map(({ ingredients }) => ingredients)).toEqual([['Mleko kokosowe'], ['Mleko']]);
  expect(names('curry mleko')).toEqual(['Curry z kurczakiem']);
  expect(names('')).toHaveLength(5);
});

it('shows only the best for one or two letters, and everything for more', () => {
  const many = createRecipeSearch(Array.from({ length: 50 }, (_, index) => recipe(index === 49 ? 'Sernik' : `Sałatka ${index}`, 'Ser')));
  expect(many('s')).toHaveLength(20);
  expect(many('se')).toHaveLength(20);
  expect(many('se')[0].recipe.name).toBe('Sernik');
  expect(many('ser')).toHaveLength(50);
  expect(many('')).toHaveLength(50);
});

it('says by which ingredient a recipe was found', () => {
  const search = createRecipeSearch([
    {
      name: 'Brownie',
      ingredients: [
        { label: null, product: { name: 'Cukier' } },
        { label: 'mąka tortowa', product: { name: 'Mąka pszenna' } },
        { label: null, product: { name: 'Mąka ziemniaczana' } },
      ],
    } as unknown as RecipeDTO,
  ]);
  const foundBy = (query: string) => search(query).map(({ ingredients }) => ingredients);
  expect(foundBy('mak')).toEqual([['mąka tortowa']]);
  // Always a name with the typed letters.
  expect(foundBy('pszen')).toEqual([['Mąka pszenna']]);
  expect(foundBy('cuk mak')).toEqual([['Cukier', 'mąka tortowa']]);
  expect(foundBy('brow mak')).toEqual([['mąka tortowa']]);
  expect(foundBy('brow')).toEqual([[]]);
});

it('knows the Polish and the English name of an ingredient', () => {
  const products = [{ id: 1, catalog_id: 'maslo' }, { id: 2, catalog_id: 'piers' }, { id: 3, catalog_id: null }] as ProductDTO[];
  const catalog = {
    produkty: [
      { id: 'maslo', pl: 'Masło', en: 'Butter', synonimy_pl: ['kostka masła'], synonimy_en: [] },
      { id: 'piers', pl: 'Pierś z kurczaka', en: 'Chicken breast', synonimy_pl: [], synonimy_en: [] },
    ],
  } as unknown as CatalogDTO;
  const dish = {
    name: 'Pasta Diavolo',
    ingredients: [[1, 'Butter'], [2, 'Chicken'], [3, 'Chili']].map(([id, name]) => ({ label: null, product: { id, name } })),
  } as unknown as RecipeDTO;
  const foundBy = (query: string) => createRecipeSearch([dish], { products, catalog })(query).map(({ ingredients }) => ingredients);
  // The name that fits what was typed.
  expect(foundBy('masło')).toEqual([['Masło']]);
  expect(foundBy('kurczak')).toEqual([['Pierś z kurczaka']]);
  expect(foundBy('butter')).toEqual([['Butter']]);
  expect(foundBy('maslo kurcz')).toEqual([['Masło', 'Pierś z kurczaka']]);
  expect(foundBy('kostka')).toEqual([]);
});

it.each([
  ['nalesniki', 'Naleśniki'],
  ['nalesnki', 'Naleśniki'],
  ['lazania', 'Lasagne'],
  ['kurcak', 'Curry z kurczakiem'],
])('forgives "%s"', (query, name) => {
  expect(names(query)).toEqual([name]);
});

it.each(['resztki', 'pizza u mamy', 'xyz'])('does not make up results for "%s"', (query) => {
  expect(names(query)).toEqual([]);
});

it('marks what was typed, also without accents', () => {
  expect(matchingParts('Placki z mąką', 'mak')).toEqual([
    { text: 'Placki z ', isMatch: false },
    { text: 'mąk', isMatch: true },
    { text: 'ą', isMatch: false },
  ]);
});
