/// <reference types="jest" />
import { daysToArrange, dishesOf, moveTo } from '@/components/menu/arrange';
import type { MealDTO } from '@/data/meals';

jest.mock('@/lib/api', () => ({}));

const soup: MealDTO = { id: 1, name: 'Zupa', date: '2026-12-25', category: 'lunch', recipe_id: null };
const toast: MealDTO = { id: 2, name: 'Tosty', date: '2026-12-26', category: 'breakfast', recipe_id: 7 };
const pizza: MealDTO = { id: 3, name: 'Pizza', date: '2026-12-27', category: 'lunch', recipe_id: 8 };
const plan = [soup, toast, pizza];
const names = (dishes: MealDTO[], date: string) => dishesOf(dishes, date).map(({ name }) => name);

it('puts a dish next to the ones of another time', () => {
  const next = moveTo(plan, 1, '2026-12-26');
  expect(names(next, '2026-12-25')).toEqual([]);
  expect(names(next, '2026-12-26')).toEqual(['Tosty', 'Zupa']);
});

it('swaps two dishes of the same time', () => {
  const next = moveTo(plan, 1, '2026-12-27');
  expect(names(next, '2026-12-25')).toEqual(['Pizza']);
  expect(names(next, '2026-12-27')).toEqual(['Zupa']);
});

it('shows two weeks before the day and two after it', () => {
  const days = daysToArrange('2027-01-04');
  expect([days[0], days[14], days.at(-1), days.length]).toEqual(['2026-12-21', '2027-01-04', '2027-01-18', 29]);
});
