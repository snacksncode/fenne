/// <reference types="jest" />
import { signsOf } from '@/lib/dish-signs';
import type { RecipeDTO } from '@/data/recipes';

const dish = (name: string, ...products: [name: string, icon: string | null][]) =>
  signsOf({ name, ingredients: products.map(([product, icon]) => ({ label: null, product: { name: product, icon } })) } as unknown as RecipeDTO);

it('begins with what is in the name, then has the meat and what it lies on', () => {
  expect(dish('Garlic Chicken Pasta', ['Garlic', null], ['Heavy Cream', 'milk'], ['Parmesan', 'cheese'], ['Pasta', 'pasta'], ['Chicken Breast', 'drumstick'])).toEqual(['pasta', 'drumstick', 'cheese']);
  expect(dish('Cream Stew', ['Heavy Cream', 'milk'], ['Potato', 'potato'], ['Carrot', 'carrot'], ['Chicken Breast', 'drumstick'])).toEqual(['drumstick', 'potato', 'milk']);
  expect(dish('Placki z cukinią', ['Jajka', 'egg'], ['Cukinia', 'cucumber'])).toEqual(['cucumber', 'egg']);
});

it('knows a pizza, and nothing about a dish of onions or an icon it cannot draw', () => {
  expect(dish('Pizza dough + stuff', ['Mozzarella', 'cheese'])).toEqual(['pizza', 'cheese']);
  expect(dish('Zupa', ['Cebula', null], ['Smok', 'dragon'])).toEqual([]);
});
