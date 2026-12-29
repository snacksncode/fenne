/// <reference types="jest" />
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import type { ReactElement } from 'react';
import { act, create, type ReactTestRenderer } from 'react-test-renderer';
import RecipesScreen from '@/app/(app)/(tabs)/recipes/index';
import type { RecipeDTO } from '@/data/recipes';
import { api } from '@/lib/api';
import { ApiError } from '@/lib/errors';

jest.mock('@/lib/api', () => ({ api: { get: jest.fn() }, request: jest.fn(async () => ({ data: { produkty: [], miary: [] }, etag: null })) }));
jest.mock('react-i18next', () => ({
  useTranslation: () => ({ t: (key: string, values?: { name: string }) => [key, values?.name].filter(Boolean).join(' '), i18n: { language: 'pl' } }),
}));
jest.mock('expo-router', () => ({ useIsFocused: () => true, useRouter: () => ({ navigate: jest.fn() }) }));
jest.mock('@/hooks/use-styles', () => {
  const { families, palettes } = jest.requireActual<typeof import('@/constants/colors')>('@/constants/colors');
  return { createStyles: () => () => ({}), useColors: () => palettes.light.screen, useMealColors: () => families.light.meals };
});
jest.mock('@/lib/haptics', () => ({ haptics: { select: () => {} } }));
jest.mock('@/components/ui/bars', () => ({ Dock: 'View', DockButton: 'DockButton', GlassField: 'GlassField', useDockDrop: () => 0, useDockHeight: () => 0, useTabsBottom: () => 0 }));
jest.mock('@/components/ui/page', () => ({
  Page: 'Page', PageHeader: ({ below }: { below: { content: object } }) => below.content, ProfileButton: 'ProfileButton', usePageTop: () => 0,
  usePagePull: () => {
    const { createElement } = jest.requireActual<typeof import('react')>('react');
    return { refreshControl: createElement('RefreshControl', { refreshing: true }) };
  },
}));
jest.mock('@/components/native/glass', () => ({ Glass: 'View' }));
jest.mock('@/components/ui/empty', () => ({ Empty: 'Empty' }));
jest.mock('@/components/ui/options', () => ({ BigButton: 'BigButton' }));
jest.mock('@/components/ui/pop-menu', () => ({ PopMenu: 'PopMenu' }));
jest.mock('@/components/recipes/recipe-pages', () => ({
  RecipePages: ({ children, ...props }: { times: object[]; chosen: number; children: (time: object, page: object, isInView: boolean) => object }) => {
    const { createElement } = jest.requireActual<typeof import('react')>('react');
    return createElement('RecipePages', { ...props, draw: children }, children(props.times[props.chosen]!, {}, true) as never);
  },
}));
jest.mock('@/components/recipes/time-strip', () => ({ TimeBar: 'TimeBar' }));
jest.mock('expo-secure-store', () => ({ getItem: () => null }));
jest.mock('@/components/recipes/layout-button', () => ({ LayoutButton: 'LayoutButton' }));
jest.mock('@/components/recipes/first-recipe', () => ({ FirstRecipe: 'FirstRecipe' }));
jest.mock('@/lib/guide', () => ({ useGuideState: () => null }));
jest.mock('@/components/recipes/recipe-list', () => ({
  RecipeList: ({ groups, empty }: { groups: { items: object[] }[]; empty: object }) => (groups.some(({ items }) => items.length > 0) ? null : empty),
}));
jest.mock('@/components/recipes/skeletons', () => ({ CardsSkeleton: 'CardsSkeleton' }));
jest.mock('@/components/native/button', () => ({ Button: 'Button' }));
jest.mock('@/components/native/text', () => ({ Text: 'Text' }));
jest.mock('@/components/native/touch', () => ({ Touch: 'Touch' }));
jest.mock('@/components/native/empty-tile', () => ({ EmptyTile: 'EmptyTile', DoneTile: 'DoneTile' }));

const recipe = (id: number, name: string, more: Partial<RecipeDTO> = {}) =>
  ({ id, name, effort: 'normal', meal_types: ['lunch'], ingredients: [], photo_id: null, ...more }) as RecipeDTO;
const soup = recipe(1, 'Zupa');
const toast = recipe(2, 'Tost', { meal_types: ['breakfast'] });

let client: QueryClient;
let screen: ReactTestRenderer;
/** Null while the server does not answer, and an error when it breaks down. */
let answer: RecipeDTO[] | Error | null;

const wait = (ms: number) => act(async () => { await jest.advanceTimersByTimeAsync(ms); });
const all = (type: string) => screen.root.findAll((node) => String(node.type) === type).map(({ props }) => props);
const list = () => screen.root.findAll((node) => typeof node.type !== 'string' && !!node.props.groups)[0]?.props;
const recipes = () => list()?.groups.flatMap(({ items }: { items: { recipe: RecipeDTO }[] }) => items.map(({ recipe: { name } }) => name));
const texts = () => all('Text').map(({ children }) => children);
const isWaiting = () => all('CardsSkeleton').length > 0;
const empty = () => all('Empty')[0]?.text;
const buttons = () => all('BigButton').map(({ text }) => text);
type Pages = { times: { name: string }[]; chosen: number; draw: (time: object, page: object, isInView: boolean) => ReactElement<{ refreshControl: ReactElement<{ refreshing: boolean }> }> };
const pages = (): Pages => all('RecipePages')[0] as never;
const choose = (name: string) => act(() => all('TimeBar')[0].onChoose(pages().times.findIndex((time) => time.name === name)));
const search = (query: string) => act(() => all('GlassField')[0].onChange(query));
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

it('keeps the page and shows empty cards while it waits', async () => {
  answer = null;
  await open();
  expect(all('Page')[0].title).toBe('common:tabs.recipes');
  expect(isWaiting()).toBe(true);
  expect(empty()).toBeUndefined();
});

it('says what has failed and tries again', async () => {
  answer = new ApiError(500, {});
  await open();
  expect(texts()).toContain('not_loaded');
  answer = [soup];
  await act(async () => all('Button')[0].onPress());
  await wait(10);
  expect(recipes()).toEqual(['Zupa']);
});

it('keeps the recipes when refreshing them fails', async () => {
  await open();
  answer = new ApiError(500, {});
  await act(async () => { await client.invalidateQueries({ queryKey: ['api', 'recipes'] }); });
  expect(recipes()).toEqual(['Tost', 'Zupa']);
});

it('can be pulled on every page, because a scroll that gets its refresh control later is made anew', async () => {
  await open();
  const refreshing = [true, false].map((isInView) => pages().draw(pages().times[0]!, {}, isInView).props.refreshControl.props.refreshing);
  expect(refreshing).toEqual([true, false]);
});

it('has only the first recipe to add in a new household', async () => {
  answer = [];
  await open();
  expect(all('FirstRecipe')).toHaveLength(1);
  expect(all('GlassField')).toEqual([]);
});

it('offers what was typed when nothing fits', async () => {
  await open();
  search('Bigos');
  expect(empty()).toBe('no_match Bigos');
  expect(buttons()).toEqual(['create Bigos']);
});

it('begins a search in all of them, and offers a new one only when none of them fits', async () => {
  await open();
  choose('many.breakfast');
  expect(recipes()).toEqual(['Tost']);
  search('zupa');
  expect(recipes()).toEqual(['Zupa']);
  expect(empty()).toBeUndefined();
  choose('many.breakfast');
  expect(empty()).toBe('no_match zupa');
  expect(buttons()).toEqual([]);
});

it('stays in a filter that has just become empty and has the way out', async () => {
  await open();
  choose('many.breakfast');
  answer = [soup];
  await act(async () => { await client.invalidateQueries({ queryKey: ['api', 'recipes'] }); });
  await wait(10);
  expect(empty()).toBe('empty');
  expect(pages().times[pages().chosen]!.name).toBe('many.breakfast');
  choose('filter_all');
  expect(recipes()).toEqual(['Zupa']);
});
