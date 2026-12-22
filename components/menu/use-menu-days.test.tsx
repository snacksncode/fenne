/// <reference types="jest" />
import { act, create, type ReactTestRenderer } from 'react-test-renderer';
import { useMenuDays } from '@/components/menu/use-menu-days';
import type { MealDTO } from '@/data/meals';

const today = '2026-12-22';
const mockMeals: MealDTO[] = [
  { id: 1, name: 'Tosty', date: '2026-12-22', category: 'breakfast', recipe_id: 7 },
  { id: 2, name: 'Pizza u mamy', date: '2026-12-22', category: 'dinner', recipe_id: null },
  { id: 3, name: 'Naleśniki', date: '2026-12-21', category: 'lunch', recipe_id: 8 },
];
let mockMissing: string[] = [];
jest.mock('@/data/meals', () => ({
  useMonthsMeals: (months: string[]) => ({ meals: mockMeals, loaded: months.filter((month) => !mockMissing.includes(month)) }),
}));

let app: ReactTestRenderer;
const seen = jest.fn();
function Probe() {
  seen(useMenuDays(today));
  return null;
}
const menu = (): ReturnType<typeof useMenuDays> => seen.mock.lastCall[0];
const titles = () => menu().entries.filter(({ type }) => type === 'title').map(({ date }) => date);

beforeEach(() => {
  mockMissing = [];
  act(() => { app = create(<Probe />); });
});
afterEach(() => act(() => app.unmount()));

it('starts with today, whose meals come before the place for another one', () => {
  expect(menu().entries.slice(0, 5)).toEqual([
    { type: 'title', date: today },
    { type: 'meal', date: today, meal: mockMeals[0] },
    { type: 'meal', date: today, meal: mockMeals[1] },
    { type: 'add', date: today },
    { type: 'title', date: '2026-12-23' },
  ]);
  expect(titles().at(-1)).toBe('2027-01-31');
});

it('puts earlier days before today only when they are asked for', () => {
  act(() => menu().showEarlier());
  expect(titles()[0]).toBe('2026-11-01');
  expect(titles()).toContain('2026-12-21');
});

it('goes as far as the day that was asked for', () => {
  act(() => menu().reach('2026-09-13'));
  expect(titles()[0]).toBe('2026-09-01');
  act(() => menu().reach('2027-04-02'));
  expect(titles().at(-1)).toBe('2027-04-30');
});

it('leaves out a month that is not here yet instead of showing it as empty', () => {
  mockMissing = ['2027-01-01'];
  act(() => app.update(<Probe />));
  expect(titles().at(-1)).toBe('2026-12-31');
});
