/// <reference types="jest" />
import type { ListItemDTO } from '@/data/list';
import { mealsAhead } from '@/data/list-rows';
import { arrange, daysToWait } from './arrange';

const today = '2026-11-14';
const aisles = [{ id: 'warzywa-i-owoce', name: 'Warzywa i owoce' }, { id: 'makarony', name: 'Makarony' }];

const row = (id: string, aisle: string, days: string[] = [], checked_at: string | null = null) =>
  ({ id, product: { aisle }, checked_at, meals: days.map((date) => ({ name: 'Curry', date })) }) as unknown as ListItemDTO;

const shown = (rows: ListItemDTO[]) =>
  arrange(rows, aisles, today).flatMap(({ aisle, items }) => [aisle!.id, ...items.map(({ row: { id } }) => id)]);

const rows = [
  row('pasta', 'makarony', ['2026-11-18']),
  row('salad', 'warzywa-i-owoce', ['2026-11-18']),
  row('pepper', 'warzywa-i-owoce', ['2026-11-15']),
];

it('follows the order of aisles and leaves for later only what is fresh', () => {
  expect(shown(rows)).toEqual(['warzywa-i-owoce', 'pepper', 'salad', 'makarony', 'pasta']);
  expect(rows.map((one) => daysToWait(one, today))).toEqual([0, 4, 0]);
});

it('counts to the nearest meal, without those that already were', () => {
  expect(daysToWait(row('a', 'warzywa-i-owoce', ['2026-11-13', '2026-11-16', '2026-11-20']), today)).toBe(0);
  expect(mealsAhead(row('a', 'makarony', ['2026-11-13', '2026-11-16', '2026-11-16']), today)).toHaveLength(1);
});

it('keeps every row in its place when something is ticked or added by somebody else', () => {
  const ticked = rows.map((one) => ({ ...one, checked_at: '2026-11-14T10:00:00Z' }));
  expect(shown(ticked)).toEqual(shown(rows));
  expect(shown([...rows, row('onion', 'warzywa-i-owoce')]).filter((id) => id !== 'onion')).toEqual(shown(rows));
});

it('shows everything also without the names of the aisles', () => {
  expect(arrange(rows, [], today)).toEqual([{ items: [{ row: rows[0], days: 0 }, { row: rows[1], days: 4 }, { row: rows[2], days: 0 }] }]);
  expect(arrange([], [], today)).toEqual([]);
});
