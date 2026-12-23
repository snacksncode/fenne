/// <reference types="jest" />
import { createKitchen } from '@/components/recipes/kitchen';
import type { HomeItemDTO } from '@/data/home';
import type { CatalogDTO, ProductDTO } from '@/data/products';
import type { RecipeDTO } from '@/data/recipes';

const catalog = {
  miary: [{ id: 'g' }, { id: 'łyżka', ml: 15 }, { id: 'pęczek' }],
  produkty: [{ id: 'maslo', baza: 'g', przeliczniki: [{ ile: 1, miara: 'łyżka', na: 15, zrodlo: 'USDA' }] }],
} as unknown as CatalogDTO;

type Line = [quantity: number | null, unit: string | null, aisle?: string, id?: number];
/** Whether a recipe with these lines fits what is free of the butter at home. Without `free` there is none of it. */
const fits = (free: number | null | undefined, lines: Line[], product: Partial<ProductDTO> = {}) =>
  createKitchen({
    items: free === undefined ? [] : [{ product: { id: 1, unit: 'g' }, free } as HomeItemDTO],
    products: [{ id: 1, catalog_id: 'maslo', conversions: [], always_have: false, ...product } as unknown as ProductDTO],
    catalog,
  })({
    ingredients: lines.map(([quantity, unit, aisle = 'nabial-i-jajka', id = 1]) => ({ quantity, unit, product: { id, aisle } })),
  } as unknown as RecipeDTO);

it('needs enough of a known amount', () => {
  expect(fits(100, [[100, 'g']])).toBe(true);
  expect(fits(100, [[101, 'g']])).toBe(false);
  // Everything waits for planned meals.
  expect(fits(0, [[1, 'g']])).toBe(false);
  expect(fits(undefined, [[1, 'g']])).toBe(false);
});

it('counts spoons, and all lines of a product together', () => {
  expect(fits(30, [[2, 'łyżka']])).toBe(true);
  expect(fits(30, [[3, 'łyżka']])).toBe(false);
  expect(fits(100, [[60, 'g'], [3, 'łyżka']])).toBe(false);
  expect(fits(30, [[2, 'łyżka']], { conversions: [{ ile: 1, miara: 'łyżka', na: 20, baza: 'g' }] })).toBe(false);
});

it('is satisfied with anything when an amount is not known', () => {
  expect(fits(null, [[5000, 'g']])).toBe(true);
  expect(fits(1, [[null, null]])).toBe(true);
  expect(fits(1, [[2, 'pęczek']])).toBe(true);
  expect(fits(undefined, [[5000, 'g']], { always_have: true })).toBe(true);
});

it('needs most of the products, without the spices', () => {
  const missing = (id: number): Line => [1, 'g', 'mieso', id];
  expect(fits(100, [[1, 'g'], missing(2)])).toBe(false);
  expect(fits(100, [[1, 'g'], [1, 'g', 'przyprawy', 3]])).toBe(true);
  expect(fits(100, [[1, 'g', 'przyprawy']])).toBe(false);
  expect(fits(100, [])).toBe(false);
});
