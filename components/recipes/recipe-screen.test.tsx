/// <reference types="jest" />
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import type { ComponentProps, ReactNode } from 'react';
import { act, create, type ReactTestRenderer } from 'react-test-renderer';
import RecipeScreen from '@/app/(app)/recipe/[id]';
import type { Page } from '@/components/native/page';
import { useCreateMeal, useDayMeals, type MealDTO } from '@/data/meals';
import type { RecipeDTO } from '@/data/recipes';
import { api } from '@/lib/api';
import { ApiError } from '@/lib/errors';

let mockParams: Record<string, string>;
jest.mock('@/lib/api', () => ({ api: { get: jest.fn(), post: jest.fn() }, getBaseUrl: () => '' }));
jest.mock('@/lib/session', () => ({ getSession: () => ({ token: '' }) }));
jest.mock('@/hooks/use-today', () => ({ useToday: () => '2026-12-23' }));
jest.mock('react-i18next', () => ({ useTranslation: () => ({ t: (key: string) => key, i18n: { language: 'pl' } }) }));
jest.mock('expo-router', () => ({ useRouter: () => ({ push: jest.fn() }), useLocalSearchParams: () => mockParams }));
jest.mock('expo-web-browser', () => ({ openBrowserAsync: jest.fn() }));
jest.mock('expo-image', () => ({ Image: 'Image' }));
jest.mock('react-native-reanimated', () => ({ __esModule: true, default: { View: 'View' }, useReducedMotion: () => true }));
jest.mock('@/components/native/page', () => ({
  Page: ({ children, footer, ...props }: { children: ReactNode | ((scroll: object) => ReactNode); footer?: ReactNode }) => {
    const { createElement } = jest.requireActual('react');
    return createElement('Page', props, typeof children === 'function' ? children({}) : children, footer);
  },
}));
jest.mock('@/components/recipes/recipe-scroll', () => ({ RecipeScroll: 'RecipeScroll' }));
jest.mock('@/components/native/row', () => ({ Row: 'Row' }));
jest.mock('@/components/native/button', () => ({ Button: 'Button' }));
jest.mock('@/components/native/text', () => ({ Text: 'Text' }));
jest.mock('@/components/native/touch', () => ({ Touch: 'Touch' }));
jest.mock('@/components/native/system-icon', () => ({ SystemIcon: 'SystemIcon' }));
jest.mock('@/components/native/aisle-tile', () => ({ AisleTile: 'AisleTile' }));
jest.mock('@/components/native/empty-tile', () => ({ EmptyTile: 'EmptyTile', DoneTile: 'DoneTile' }));
jest.mock('@/lib/sheet-context', () => ({ useSheets: () => ({ present: jest.fn() }) }));

const flour = { id: 1, label: null, quantity: 200, unit: 'g', product: { id: 5, name: 'Mąka', aisle: 'sypkie' } };
const salt = { id: 2, label: ' ', quantity: null, unit: null, product: { id: 6, name: 'Sól', aisle: 'przyprawy' } };
const pancakes = {
  id: 7, name: 'Placki', photo_id: 3, notes: 'Wymieszaj.\nUsmaż.', source_url: null, ingredients: [flour, salt],
} as unknown as RecipeDTO;
const meal: MealDTO = { id: 4, name: 'Placki', date: '2026-12-23', category: 'lunch', recipe_id: 7 };

let client: QueryClient;
let screen: ReactTestRenderer;
let answer: RecipeDTO[] | Error | null;

const wait = (ms: number) => act(async () => { await jest.advanceTimersByTimeAsync(ms); });
const all = (type: string) => screen.root.findAll((node) => String(node.type) === type).map(({ props }) => props);
const page = () => all('Page')[0] as ComponentProps<typeof Page>;
const texts = () => all('Text').map(({ children }) => children).filter((text) => typeof text === 'string' && text.trim());
const rows = () => all('Row').map(({ name }) => name);
const isWaiting = () => all('View').some(({ accessibilityRole }) => accessibilityRole === 'progressbar');
const buttons = () => all('Button').map(({ title, isDisabled }) => (isDisabled ? `(${title})` : title));
const shown = () => all('RecipeScroll')[0]?.recipe;
const open = async (ms = 10) => {
  act(() => { screen = create(<QueryClientProvider client={client}><RecipeScreen /></QueryClientProvider>); });
  await wait(ms);
};
const refresh = async () => {
  await act(async () => { await client.invalidateQueries({ queryKey: ['api', 'recipes'] }); });
  await wait(10);
};

beforeEach(() => {
  jest.useFakeTimers();
  jest.mocked(api.post).mockReset();
  mockParams = { id: '7' };
  client = new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: Infinity } } });
  answer = [pancakes];
  jest.mocked(api.get).mockImplementation((path) => {
    if (path !== '/recipes') return Promise.resolve([meal]) as never;
    if (!answer) return new Promise(() => {});
    return (answer instanceof Error ? Promise.reject(answer) : Promise.resolve(answer)) as never;
  });
});
afterEach(() => {
  act(() => screen.unmount());
  client.clear();
  jest.useRealTimers();
});

it('shows everything at once when it is opened from the list', async () => {
  client.setQueryData(['api', 'recipes'], [pancakes]);
  await open(0);
  expect(shown()).toMatchObject({ name: 'Placki', photo_id: 3 });
  expect(rows()).toEqual(['Mąka', 'Sól']);
  expect(texts()).toEqual(['ingredients', 'spices', 'preparation', 'Wymieszaj.', 'Usmaż.']);
  expect(buttons()).toEqual(['to_menu', 'cook_start']);
});

it('has the name from the Menu while the ingredients are still on their way', async () => {
  mockParams = { id: '7', meal: '4', date: '2026-12-23' };
  answer = null;
  await open(400);
  expect(shown()).toEqual({ id: 7, name: 'Placki', photo_id: null });
  expect(isWaiting()).toBe(false);
  await wait(200);
  expect(isWaiting()).toBe(true);
  expect(texts()).toEqual(['ingredients']);
  expect(buttons()).toEqual(['change_in_menu', '(cook_start)']);
  expect(page().buttons).toMatchObject([{ label: 'change', isDisabled: true }]);
});

it('keeps a meal that was opened before the server gave it an id', async () => {
  let isSaved = false;
  jest.mocked(api.get).mockImplementation((path) => Promise.resolve(path === '/recipes' ? [pancakes] : isSaved ? [meal] : []) as never);
  let save!: () => void;
  jest.mocked(api.post).mockReturnValue(new Promise((resolve) => { save = () => { isSaved = true; resolve(meal as never); }; }) as never);
  let added: MealDTO | undefined;
  let send!: ReturnType<typeof useCreateMeal>['mutateAsync'];
  function Adding() {
    send = useCreateMeal().mutateAsync;
    added = useDayMeals(meal.date).data?.[0];
    return null;
  }
  let adding!: ReactTestRenderer;
  act(() => { adding = create(<QueryClientProvider client={client}><Adding /></QueryClientProvider>); });
  await wait(10);
  await act(async () => void send({ name: meal.name, date: meal.date, category: meal.category, recipe_id: 7 }));
  await wait(10);
  expect(added!.id).toBeLessThan(0);
  mockParams = { id: '7', meal: String(added!.id), date: meal.date };
  await open();
  expect(buttons()).toEqual(['change_in_menu', 'cook_start']);
  await act(async () => save());
  await wait(50);
  expect(added!.id).toBe(meal.id);
  expect(buttons()).toEqual(['change_in_menu', 'cook_start']);
  act(() => adding.unmount());
});

it('keeps the name and says what has failed', async () => {
  mockParams = { id: '7', meal: '4', date: '2026-12-23' };
  answer = new ApiError(500, {});
  await open();
  expect(shown().name).toBe('Placki');
  expect(texts()).toContain('one_not_loaded');
  expect(texts()).not.toContain('ingredients');
});

it('has no headings of parts that a recipe does not have', async () => {
  answer = [{ ...pancakes, ingredients: [], notes: null }];
  await open();
  expect(texts()).toEqual([]);
  expect(rows()).toEqual(['fill_in']);
  expect(buttons()).toEqual(['to_menu']);
  answer = [{ ...pancakes, ingredients: [flour] as never, notes: ' ' }];
  await refresh();
  expect(texts()).toEqual(['ingredients']);
  answer = [{ ...pancakes, ingredients: [], notes: 'Usmaż.' }];
  await refresh();
  expect(texts()).toEqual(['preparation', 'Usmaż.']);
});

it('looks like a recipe without a photo when the photo cannot be loaded', async () => {
  await open();
  expect(page().isOpenAbove).toBe(true);
  act(() => all('RecipeScroll')[0].onPhotoLost());
  expect(page().isOpenAbove).toBe(false);
  expect(page().buttons).toMatchObject([{ label: 'change' }]);
  expect(shown().photo_id).toBeNull();
  // A new one is shown.
  answer = [{ ...pancakes, photo_id: 8 }];
  await refresh();
  expect(shown().photo_id).toBe(8);
});

it('says that a recipe is gone only when the server does not have it', async () => {
  // The recipes from before are here, but the fresh ones on their way may have it.
  client.setQueryData(['api', 'recipes'], []);
  void client.prefetchQuery({ queryKey: ['api', 'recipes'], queryFn: () => new Promise(() => {}), staleTime: 0 });
  await open(600);
  expect(texts()).not.toContain('gone');
  expect(isWaiting()).toBe(true);
});

it('brings a missing recipe back once, however often it is touched, and does not blink meanwhile', async () => {
  jest.mocked(api.post).mockReturnValue(new Promise(() => {}) as never);
  answer = [];
  await open();
  expect(texts()).toEqual(['gone']);
  const bringBack = () => all('Button')[0].onPress();
  await act(async () => bringBack());
  await act(async () => bringBack());
  expect(api.post).toHaveBeenCalledTimes(1);
  answer = null;
  await act(async () => void client.invalidateQueries({ queryKey: ['api', 'recipes'] }));
  expect(texts()).toEqual(['gone']);
});
