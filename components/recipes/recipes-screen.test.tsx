/// <reference types="jest" />
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import type { ComponentProps, ReactNode } from 'react';
import { act, create, type ReactTestRenderer } from 'react-test-renderer';
import RecipesScreen from '@/app/(app)/(tabs)/recipes/index';
import type { Page } from '@/components/native/page';
import type { RecipeDTO } from '@/data/recipes';
import { api } from '@/lib/api';
import { ApiError } from '@/lib/errors';

jest.mock('@/lib/api', () => ({ api: { get: jest.fn() }, request: jest.fn(async () => ({ data: { produkty: [], miary: [] }, etag: null })) }));
jest.mock('react-i18next', () => ({
  useTranslation: () => ({ t: (key: string, values?: { name: string }) => [key, values?.name].filter(Boolean).join(' '), i18n: { language: 'pl' } }),
}));
jest.mock('expo-router', () => ({ useRouter: () => ({ push: jest.fn() }) }));
jest.mock('@shopify/flash-list', () => ({ FlashList: jest.requireActual('react-native').FlatList }));
jest.mock('react-native-reanimated', () => ({ __esModule: true, default: { View: 'View' }, useReducedMotion: () => true }));
jest.mock('@/components/native/page', () => ({
  Page: ({ children, search, ...props }: { children: (scroll: object) => ReactNode; search?: { results?: ReactNode } }) => {
    const { createElement } = jest.requireActual('react');
    return createElement('Page', { ...props, search }, search?.results || children({}));
  },
}));
jest.mock('@/components/native/row', () => ({ Row: 'Row' }));
jest.mock('@/components/native/button', () => ({ Button: 'Button' }));
jest.mock('@/components/native/text', () => ({ Text: 'Text' }));
jest.mock('@/components/native/touch', () => ({ Touch: 'Touch' }));
jest.mock('@/components/native/system-icon', () => ({ SystemIcon: 'SystemIcon' }));
jest.mock('@/components/native/aisle-tile', () => ({ AisleTile: 'AisleTile' }));
jest.mock('@/components/native/empty-tile', () => ({ EmptyTile: 'EmptyTile', DoneTile: 'DoneTile' }));
jest.mock('@/components/recipes/recipe-row', () => ({ RecipeRow: 'RecipeRow' }));

const recipe = (id: number, name: string, more: Partial<RecipeDTO> = {}) =>
  ({ id, name, effort: 'normal', meal_types: ['lunch'], ingredients: [], photo_id: null, ...more }) as RecipeDTO;
const soup = recipe(1, 'Zupa');
const toast = recipe(2, 'Tost', { effort: 'quick' });

let client: QueryClient;
let screen: ReactTestRenderer;
/** Null while the server does not answer, and an error when it breaks down. */
let answer: RecipeDTO[] | Error | null;

const wait = (ms: number) => act(async () => { await jest.advanceTimersByTimeAsync(ms); });
const all = (type: string) => screen.root.findAll((node) => String(node.type) === type).map(({ props }) => props);
const page = () => all('Page')[0] as ComponentProps<typeof Page>;
const recipes = () => all('RecipeRow').map(({ recipe: { name } }) => name);
const texts = () => all('Text').map(({ children }) => children).filter((text) => typeof text === 'string' && text.trim());
const isWaiting = () => all('View').some(({ accessibilityRole }) => accessibilityRole === 'progressbar');
const button = (title: string) => all('Button').find((props) => props.title === title);
const filters = () => page().buttons?.[0]?.items?.map(({ label }) => label);
const choose = (label: string) => act(() => page().buttons![0].items!.find((item) => item.label === label)!.onPress());
const search = (query: string) => act(() => page().search!.onChange(query));
const open = async (ms = 10) => {
  act(() => { screen = create(<QueryClientProvider client={client}><RecipesScreen /></QueryClientProvider>); });
  await wait(ms);
};

beforeEach(() => {
  jest.useFakeTimers();
  client = new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: Infinity } } });
  answer = [soup, toast];
  jest.mocked(api.get).mockImplementation((path) => {
    if (path !== '/recipes') return Promise.resolve([]) as never;
    if (!answer) return new Promise(() => {});
    return (answer instanceof Error ? Promise.reject(answer) : Promise.resolve(answer)) as never;
  });
});
afterEach(() => {
  act(() => screen.unmount());
  client.clear();
  jest.useRealTimers();
});

it('keeps the page while it waits, and shows rows only when it takes long', async () => {
  answer = null;
  await open(400);
  expect(isWaiting()).toBe(false);
  expect(page()).toMatchObject({ title: 'common:tabs.recipes', add: { label: 'new' }, search: { placeholder: 'search' } });
  expect(page().buttons).toEqual([{ label: 'filters', symbol: 'more', isDisabled: true }]);
  await wait(200);
  expect(isWaiting()).toBe(true);
  expect(texts()).not.toContain('empty');
});

it('does not offer to add what was typed before the recipes are here', async () => {
  answer = null;
  await open();
  search('zupa');
  await wait(600);
  expect(isWaiting()).toBe(true);
  expect(all('Row')).toEqual([]);
});

it('says what has failed and tries again', async () => {
  answer = new ApiError(500, {});
  await open();
  expect(texts()).toContain('not_loaded');
  expect(page().search).toBeDefined();
  answer = [soup];
  await act(async () => button('try_again')!.onPress());
  await wait(10);
  expect(recipes()).toEqual(['Zupa']);
});

it('keeps the recipes when refreshing them fails', async () => {
  await open();
  answer = new ApiError(500, {});
  await act(async () => { await client.invalidateQueries({ queryKey: ['api', 'recipes'] }); });
  expect(recipes()).toEqual(['Tost', 'Zupa']);
  expect(texts()).toEqual([]);
});

it('has nothing to search or filter in a new household', async () => {
  answer = [];
  await open();
  expect(texts()).toEqual(['empty', 'empty_detail']);
  expect(page().search).toBeUndefined();
  expect(page().buttons).toEqual([]);
  // The plus of the page does it.
  expect(all('Button')).toEqual([]);
});

it('offers what was typed when nothing fits', async () => {
  await open();
  search('Bigos');
  expect(all('Row').map(({ name }) => name)).toEqual(['create Bigos']);
});

it('finds also what the filter hides instead of offering to add it again', async () => {
  await open();
  choose('Effort.quick');
  search('zupa');
  expect(all('Row')).toEqual([]);
  expect(recipes()).toEqual(['Zupa']);
});

it('stays in a filter that has just become empty and shows the way out', async () => {
  await open();
  choose('Effort.quick');
  expect(recipes()).toEqual(['Tost']);
  answer = [soup];
  await act(async () => { await client.invalidateQueries({ queryKey: ['api', 'recipes'] }); });
  await wait(10);
  expect(page().title).toBe('Effort.quick');
  expect(texts()).toEqual(['empty_filter']);
  expect(filters()).toContain('Effort.quick');
  act(() => button('show_all')!.onPress());
  expect(recipes()).toEqual(['Zupa']);
  expect(filters()).not.toContain('Effort.quick');
});
