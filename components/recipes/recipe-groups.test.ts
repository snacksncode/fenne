/// <reference types="jest" />
import { inColumns, inRows, linesOf } from '@/components/recipes/columns';
import { type DishItem, rowsOf } from '@/components/recipes/recipe-groups';
import type { RecipeDTO } from '@/data/recipes';

const card = (id: number, more: object = {}, name = 'Leczo') => ({ recipe: { id, name, photo_id: null, meal_types: [], ingredients: [] } as unknown as RecipeDTO, ingredients: [], ...more }) as DishItem;

it('has a heading only over cards, and the suggestions are of the same height', () => {
  const rows = rowsOf([{ id: 's', heading: 'suggested', items: [card(1), card(2, {}, 'Bardzo długa nazwa dania z ryżem i kurczakiem')] }, { id: 'lunch', heading: 'lunch', items: [{ name: 'Bigos' }] }, { id: 'dinner', heading: 'dinner', items: [] }]);
  expect(rows.map(({ key, isWide }) => [key, isWide])).toEqual([['s', true], ['1-s', false], ['2-s', false], ['lunch', true], ['name-lunch', true]]);
  const [, one, other] = inColumns(rows, 362, 1).placed;
  expect([one!.x, other!.x]).toEqual([0, 187]);
  expect(one!.height).toBe(other!.height);
});

it('puts each card under the column that ends higher, and what is wide under both', () => {
  const rows = rowsOf([{ id: 'a', items: [card(1, {}, 'Bardzo długa nazwa dania z ryżem'), card(2), card(3)] }, { id: 'b', heading: 'lunch', items: [card(4)] }]);
  const { placed, height } = inColumns(rows, 362, 1);
  expect(placed.map(({ x }) => x)).toEqual([0, 187, 187, 0, 0]);
  const ends = placed.map((one) => one.y + one.height);
  expect(placed[2]!.y).toBe(ends[1]! + 12);
  expect(placed[3]!.y).toBeGreaterThan(Math.max(...ends.slice(0, 3)));
  expect(height).toBe(ends[4]! + 12);
});

it('puts the cards of a list one under another, and a longer name or a photo makes a higher one', () => {
  const photo = { recipe: { ...(card(3) as { recipe: RecipeDTO }).recipe, photo_id: 7 }, ingredients: [] } as DishItem;
  const rows = rowsOf([{ id: 'a', items: [card(1), card(2, {}, 'Bardzo długa nazwa dania z ryżem i kurczakiem')] }, { id: 'b', heading: 'lunch', items: [photo] }]);
  const { placed: [one, other, heading, last], height } = inRows(rows, 362, 1);
  expect(other!.y).toBe(one!.y + one!.height + 12);
  expect(Math.min(other!.height, last!.height)).toBeGreaterThan(one!.height);
  expect(heading!.y).toBeGreaterThan(other!.y + other!.height);
  expect(height).toBe(last!.y + last!.height + 12);
});

it('counts the lines of a name', () => {
  expect(linesOf('Carbonara', 143, 18)).toBe(1);
  expect(linesOf('Garlic Chicken Pasta', 143, 18)).toBe(2);
  expect(linesOf('Konstantynopolitańczykowianeczka', 143, 18)).toBeGreaterThan(1);
});
