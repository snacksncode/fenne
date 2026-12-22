/// <reference types="jest" />
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useEffect } from 'react';
import { act, create, type ReactTestRenderer } from 'react-test-renderer';
import { api } from '@/lib/api';
import { useCreateMeal, useDayMeals, useDeleteMeal, useSuggestedRecipes, useSwapMeals, useUpdateMeal, type MealDTO } from './meals';

jest.mock('@/lib/api', () => ({ api: { get: jest.fn(), post: jest.fn(), patch: jest.fn(), delete: jest.fn() } }));

const curry: MealDTO = { id: 1, name: 'Curry', date: '2026-12-22', category: 'dinner', recipe_id: 7 };
const soup: MealDTO = { id: 2, name: 'Zupa', date: '2026-12-23', category: 'lunch', recipe_id: null };

const useScreen = () => ({
  tuesday: useDayMeals('2026-12-22').data?.map(({ name }) => name),
  wednesday: useDayMeals('2026-12-23').data?.map(({ name }) => name),
  suggested: useSuggestedRecipes('2026-12-22', 'lunch'),
  create: useCreateMeal(),
  update: useUpdateMeal(),
  remove: useDeleteMeal(),
  swap: useSwapMeals(),
});
let screen: ReturnType<typeof useScreen>;
let client: QueryClient;
let app: ReactTestRenderer;
let saved: MealDTO[];
let suggestion: Promise<unknown>;

function Screen() {
  const current = useScreen();
  useEffect(() => {
    screen = current;
  });
  return null;
}
const wait = (ms = 10) => act(async () => { await jest.advanceTimersByTimeAsync(ms); });
const open = async () => {
  act(() => { app = create(<QueryClientProvider client={client}><Screen /></QueryClientProvider>); });
  await wait();
};
/** An answer of the server that comes when the test wants it. */
const later = () => {
  let answer!: { resolve: (value?: unknown) => void; reject: (error: Error) => void };
  const promise = new Promise((resolve, reject) => { answer = { resolve, reject }; });
  return { promise: promise as Promise<never>, ...answer };
};

beforeEach(() => {
  jest.useFakeTimers();
  saved = [curry, soup];
  suggestion = Promise.resolve([{ id: 7, name: 'Curry' }]);
  jest.mocked(api.get).mockImplementation((path) => (path.startsWith('/meal_suggestion') ? suggestion : Promise.resolve(saved)) as never);
  client = new QueryClient({ defaultOptions: { queries: { gcTime: Infinity, retry: false }, mutations: { gcTime: Infinity } } });
});
afterEach(() => {
  act(() => app.unmount());
  client.clear();
  jest.useRealTimers();
});

it('shows a moved meal before the server answers and keeps it after', async () => {
  const answer = later();
  jest.mocked(api.patch).mockReturnValue(answer.promise);
  await open();
  void screen.update.mutateAsync({ meal: curry, changes: { date: '2026-12-23' } });
  await wait();
  expect([screen.tuesday, screen.wednesday]).toEqual([[], ['Zupa', 'Curry']]);

  saved = [{ ...curry, date: '2026-12-23' }, soup];
  answer.resolve();
  await wait();
  expect([screen.tuesday, screen.wednesday]).toEqual([[], ['Zupa', 'Curry']]);
});

it('takes a refused change back', async () => {
  const answer = later();
  jest.mocked(api.post).mockReturnValue(answer.promise);
  await open();
  const refused = expect(screen.swap.mutateAsync([curry, soup])).rejects.toThrow('refused');
  await wait();
  expect([screen.tuesday, screen.wednesday]).toEqual([['Zupa'], ['Curry']]);

  answer.reject(new Error('refused'));
  await wait();
  await refused;
  expect([screen.tuesday, screen.wednesday]).toEqual([['Curry'], ['Zupa']]);
});

it('adds and removes at once', async () => {
  jest.mocked(api.post).mockReturnValue(later().promise);
  jest.mocked(api.delete).mockReturnValue(later().promise);
  await open();
  void screen.create.mutateAsync({ name: 'Pizza u mamy', date: '2026-12-22', category: 'lunch', recipe_id: null });
  void screen.remove.mutateAsync(curry);
  await wait();
  expect(screen.tuesday).toEqual(['Pizza u mamy']);
});

it('leaves out suggestions that come too late', async () => {
  const answer = later();
  suggestion = answer.promise;
  await open();
  expect(screen.suggested).toBeNull();
  await wait(400);
  expect(screen.suggested).toEqual([]);
  answer.resolve([{ id: 7, name: 'Curry' }]);
  await wait();
  expect(screen.suggested).toEqual([]);
});
