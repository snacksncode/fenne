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
let mockFailed: string[] = [];
jest.mock('@/data/meals', () => ({
  useMonthsMeals: (months: string[]) => ({
    meals: mockMeals,
    loaded: months.filter((month) => !mockMissing.includes(month) && !mockFailed.includes(month)),
    failed: months.filter((month) => mockFailed.includes(month)),
  }),
}));

let app: ReactTestRenderer;
const seen = jest.fn();
function Probe() {
  seen(useMenuDays(today));
  return null;
}
const menu = (): ReturnType<typeof useMenuDays> => seen.mock.lastCall[0];
const dates = () => menu().days.map(({ date }) => date);

beforeEach(() => {
  mockMissing = [];
  mockFailed = [];
  act(() => { app = create(<Probe />); });
});
afterEach(() => act(() => app.unmount()));

it('starts with today and leaves empty days empty', () => {
  expect(menu().days.slice(0, 2)).toEqual([
    { date: today, meals: [mockMeals[0], mockMeals[1]] },
    { date: '2026-12-23', meals: [] },
  ]);
  expect(dates().at(-1)).toBe('2027-01-31');
});

it('puts earlier days before today only when they are asked for', () => {
  act(() => menu().showEarlier());
  expect(dates()[0]).toBe('2026-11-01');
  expect(dates()).toContain('2026-12-21');
});

it('goes as far as the day that was asked for', () => {
  act(() => menu().reach('2026-09-13'));
  expect(dates()[0]).toBe('2026-09-01');
  act(() => menu().reach('2027-04-02'));
  expect(dates().at(-1)).toBe('2027-04-30');
});

it('has every day at once and tells unknown meals from none', () => {
  mockMissing = ['2026-12-01'];
  mockFailed = ['2027-01-01'];
  act(() => app.update(<Probe />));
  expect(menu().days[0]).toEqual({ date: today });
  expect(menu().days.at(-1)).toEqual({ date: '2027-01-31', isFailed: true });
});
