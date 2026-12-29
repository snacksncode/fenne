import { QueryClient } from '@tanstack/react-query';
import { readyFirstPhotos } from '@/data/first-photos';
import { monthMealsQuery } from '@/data/meals';
import { recipesQuery, type RecipeDTO } from '@/data/recipes';
import { makeReady } from '@/lib/ready-photos';

jest.mock('@/lib/ready-photos', () => ({ makeReady: jest.fn(async () => {}) }));
jest.mock('@/lib/api', () => ({ api: {} }));

const today = '2026-12-10';
const open = () => {
  const client = new QueryClient();
  client.setQueryData(recipesQuery.queryKey, [1, 2, 3].map((id) => ({ id, photo_id: id === 2 ? null : id })) as RecipeDTO[]);
  client.setQueryData(monthMealsQuery(today).queryKey, [
    { id: 1, name: 'Wczoraj', date: '2026-12-09', category: 'lunch', recipe_id: 1 },
    { id: 2, name: 'Jutro', date: '2026-12-11', category: 'lunch', recipe_id: 3 },
    { id: 3, name: 'Bez zdjęcia', date: today, category: 'lunch', recipe_id: 2 },
    { id: 4, name: 'Sama nazwa', date: today, category: 'dinner', recipe_id: null },
  ]);
  return client;
};
beforeEach(() => jest.mocked(makeReady).mockClear());
afterEach(() => jest.useRealTimers());

it('makes the photos of the next dishes ready', async () => {
  await readyFirstPhotos(open(), today);
  expect(jest.mocked(makeReady).mock.calls.map(([recipe]) => recipe.id)).toEqual([3]);
});

it('does not hold the start for a photo that has to be downloaded', async () => {
  jest.useFakeTimers();
  jest.mocked(makeReady).mockReturnValueOnce(new Promise(() => {}));
  const start = readyFirstPhotos(open(), today);
  await jest.advanceTimersByTimeAsync(300);
  await expect(start).resolves.toBeUndefined();
});
