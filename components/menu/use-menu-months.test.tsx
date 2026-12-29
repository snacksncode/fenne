/// <reference types="jest" />
import { act, create, type ReactTestRenderer } from 'react-test-renderer';
import { useMenuMonths } from '@/components/menu/use-menu-months';
import { monthOfDay, toDayNumber } from '@/date-tools';

const mockMeals = [
  { id: 1, name: 'Tosty', date: '2026-12-22', category: 'breakfast', recipe_id: 7 },
  { id: 2, name: 'Pizza u mamy', date: '2026-12-22', category: 'dinner', recipe_id: null },
];
const mockAsked = jest.fn();
const mockError = new Error('down');
jest.mock('@/data/meals', () => ({
  useMonthsMeals: (months: string[]) => {
    mockAsked(months);
    return { meals: mockMeals, loaded: ['2026-12-01'], failed: ['2027-01-01'], error: mockError, retry: () => {} };
  },
}));

it('knows an empty day from one that is not here yet or failed', () => {
  const seen = jest.fn();
  const december = monthOfDay(toDayNumber('2026-12-25'));
  function Probe() {
    seen(useMenuMonths([december + 1, december, december - 1, december]));
    return null;
  }
  let app!: ReactTestRenderer;
  act(() => { app = create(<Probe />); });
  const menu: ReturnType<typeof useMenuMonths> = seen.mock.lastCall![0];
  expect(mockAsked).toHaveBeenLastCalledWith(['2026-11-01', '2026-12-01', '2027-01-01']);
  expect(menu.mealsOf('2026-12-22')).toEqual(mockMeals);
  expect(menu.mealsOf('2026-12-23')).toEqual([]);
  expect([menu.mealsOf('2026-11-30'), menu.failureOf('2026-11-30')]).toEqual([undefined, undefined]);
  expect(menu.failureOf('2027-01-04')?.error).toBe(mockError);
  act(() => app.unmount());
});
