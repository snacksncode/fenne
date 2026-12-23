/// <reference types="jest" />
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useEffect } from 'react';
import { act, create, type ReactTestRenderer } from 'react-test-renderer';
import type { MealCategory } from '@/data/recipes';
import { api } from '@/lib/api';
import {
  useCreateMeal,
  useDayMeals,
  useDeleteMeal,
  useMealOfDay,
  useMonthsMeals,
  useSuggestedRecipes,
  useSwapMeals,
  useUpdateMeal,
  type MealDTO,
} from './meals';

jest.mock('@/lib/api', () => ({ api: { get: jest.fn(), post: jest.fn(), patch: jest.fn(), delete: jest.fn() } }));

const curry: MealDTO = { id: 1, name: 'Curry', date: '2026-12-22', category: 'dinner', recipe_id: 7 };
const soup: MealDTO = { id: 2, name: 'Zupa', date: '2026-12-23', category: 'lunch', recipe_id: null };

let suggestFor: MealCategory;
let openedId: number;

const useScreen = () => ({
  meals: useDayMeals('2026-12-22').data,
  opened: useMealOfDay('2026-12-22', openedId),
  months: useMonthsMeals(['2026-12-01']),
  tuesday: useDayMeals('2026-12-22').data?.map(({ name }) => name),
  wednesday: useDayMeals('2026-12-23').data?.map(({ name }) => name),
  suggested: useSuggestedRecipes('2026-12-22', suggestFor),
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
  suggestFor = 'lunch';
  openedId = 0;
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

const pizza = { name: 'Pizza u mamy', date: '2026-12-22', category: 'lunch', recipe_id: null } as const;

it('changes a meal that is still being added as soon as it has its real id', async () => {
  const added = later();
  jest.mocked(api.post).mockReturnValue(added.promise);
  jest.mocked(api.patch).mockReset().mockReturnValue(later().promise);
  await open();
  void screen.create.mutateAsync(pizza);
  await wait();
  const isNew = screen.meals!.find(({ name }) => name === pizza.name)!;
  expect(isNew.id).toBeLessThan(0);
  void screen.update.mutateAsync({ meal: isNew, changes: { date: '2026-12-23' } });
  await wait();
  expect([screen.tuesday, screen.wednesday]).toEqual([['Curry'], ['Zupa', 'Pizza u mamy']]);
  expect(api.patch).not.toHaveBeenCalled();

  saved = [curry, soup, { ...pizza, id: 9 }];
  added.resolve({ ...pizza, id: 9 });
  await wait();
  expect(api.patch).toHaveBeenCalledWith('/meals/9', { date: '2026-12-23' });
  // Not left in the old place and not there twice.
  expect([screen.tuesday, screen.wednesday]).toEqual([['Curry'], ['Zupa', 'Pizza u mamy']]);
});

it('swaps and removes a meal that is still being added, and fails with it', async () => {
  const [added, lost] = [later(), later()];
  jest.mocked(api.post).mockReset().mockReturnValueOnce(added.promise).mockReturnValue(later().promise);
  jest.mocked(api.delete).mockReset();
  await open();
  void screen.create.mutateAsync(pizza);
  await wait();
  void screen.swap.mutateAsync([screen.meals!.find(({ id }) => id < 0)!, soup]);
  await wait();
  expect(api.post).toHaveBeenCalledTimes(1);
  added.resolve({ ...pizza, id: 9 });
  await wait();
  expect(api.post).toHaveBeenLastCalledWith('/meals/swap', { meal_ids: [9, 2] });

  jest.mocked(api.post).mockReturnValue(lost.promise);
  const refusedAdd = expect(screen.create.mutateAsync({ ...pizza, name: 'Placki' })).rejects.toThrow('lost');
  await wait();
  const refused = expect(screen.remove.mutateAsync(screen.meals!.find(({ name }) => name === 'Placki')!)).rejects.toThrow('lost');
  await wait();
  lost.reject(new Error('lost'));
  await wait();
  await Promise.all([refusedAdd, refused]);
  expect(api.delete).not.toHaveBeenCalled();
});

it('finds a meal by the id it had before the server answered, and has it only once while fresh data loads', async () => {
  const added = later();
  jest.mocked(api.post).mockReturnValue(added.promise);
  await open();
  void screen.create.mutateAsync(pizza);
  await wait();
  openedId = screen.meals!.find(({ id }) => id < 0)!.id;
  act(() => app.update(<QueryClientProvider client={client}><Screen /></QueryClientProvider>));
  expect(screen.opened).toMatchObject(pizza);
  added.resolve({ ...pizza, id: 9 });
  saved = [curry, soup, { ...pizza, id: 9 }];
  await wait();
  expect(screen.opened).toMatchObject({ ...pizza, id: 9 });
  expect(screen.tuesday).toEqual(['Pizza u mamy', 'Curry']);
});

it('keeps the suggestions until the ones for another time are here', async () => {
  await open();
  const forLunch = { category: 'lunch', recipes: [{ id: 7, name: 'Curry' }] };
  expect(screen.suggested).toEqual(forLunch);
  const answer = later();
  suggestion = answer.promise;
  suggestFor = 'dinner';
  act(() => app.update(<QueryClientProvider client={client}><Screen /></QueryClientProvider>));
  await wait(1000);
  expect(screen.suggested).toEqual(forLunch);
  answer.resolve([{ id: 8, name: 'Tosty' }]);
  await wait();
  expect(screen.suggested).toEqual({ category: 'dinner', recipes: [{ id: 8, name: 'Tosty' }] });
});

it('remembers why a month is missing while it is tried again', async () => {
  const error = new Error('down');
  jest.mocked(api.get).mockRejectedValue(error);
  await open();
  expect(screen.months).toMatchObject({ loaded: [], failed: ['2026-12-01'], error });
  const answer = later();
  jest.mocked(api.get).mockReturnValue(answer.promise);
  void screen.months.retry();
  await wait();
  expect(screen.months).toMatchObject({ failed: ['2026-12-01'], error });
  answer.resolve(saved);
  await wait();
  expect(screen.months).toMatchObject({ loaded: ['2026-12-01'], failed: [], error: null });
});

it('leaves out suggestions that come too late', async () => {
  const answer = later();
  suggestion = answer.promise;
  await open();
  expect(screen.suggested).toBeNull();
  await wait(400);
  expect(screen.suggested).toEqual({ category: 'lunch', recipes: [] });
  answer.resolve([{ id: 7, name: 'Curry' }]);
  await wait();
  expect(screen.suggested).toEqual({ category: 'lunch', recipes: [] });
});
