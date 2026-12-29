/// <reference types="jest" />
import { inColumns, inRows, linesOf } from '@/components/recipes/columns';
import { rowsOf } from '@/components/recipes/recipe-groups';
import type { FoundRecipe } from '@/components/recipes/search';
import type { RecipeDTO } from '@/data/recipes';

const card = (id: number, more: object = {}, name = 'Leczo') => ({ recipe: { id, name, photo_id: null, meal_types: [], ingredients: [] } as unknown as RecipeDTO, ingredients: [], ...more }) as FoundRecipe;

it('has a heading only over cards, and the suggestions are of the same height', () => {
  const rows = rowsOf([{ id: 's', heading: 'suggested', items: [card(1), card(2, {}, 'Bardzo długa nazwa dania z ryżem i kurczakiem')] }, { id: 'lunch', heading: 'lunch', items: [card(3)] }, { id: 'dinner', heading: 'dinner', items: [] }]);
  expect(rows.map(({ key }) => key)).toEqual(['s', '1-0', '2-0', 'lunch', '3-0']);
  const [, one, other] = inColumns(rows, 362, 1).placed;
  expect([one!.x, other!.x]).toEqual([0, 187]);
  expect(one!.height).toBe(other!.height);
});

it('keeps the name of a card when it goes to another group, and gives a second one of the same recipe its own', () => {
  const names = (groups: Parameters<typeof rowsOf>[0]) => rowsOf(groups).map(({ key }) => key);
  expect(names([{ id: 'lunch', items: [card(1), card(2)] }, { id: 'dinner', items: [card(1)] }])).toEqual(['1-0', '2-0', '1-1']);
  expect(names([{ id: 'found', items: [card(1)] }])).toEqual(['1-0']);
});

it('puts each card under the column that ends higher, and a heading under both', () => {
  const rows = rowsOf([{ id: 'a', items: [card(1, {}, 'Bardzo długa nazwa dania z ryżem'), card(2), card(3)] }, { id: 'b', heading: 'lunch', items: [card(4)] }]);
  const { placed, height } = inColumns(rows, 362, 1);
  expect(placed.map(({ x }) => x)).toEqual([0, 187, 187, 0, 0]);
  const ends = placed.map((one) => one.y + one.height);
  expect(placed[2]!.y).toBe(ends[1]! + 12);
  expect(placed[3]!.y).toBeGreaterThan(Math.max(...ends.slice(0, 3)));
  expect(height).toBe(ends[4]! + 12);
});

it('puts the cards of a list one under another, and a longer name or a photo makes a higher one', () => {
  const photo = { recipe: { ...card(3).recipe, photo_id: 7 }, ingredients: [] } as FoundRecipe;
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
