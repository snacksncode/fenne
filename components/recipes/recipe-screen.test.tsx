/// <reference types="jest" />
import { Check } from 'lucide-react-native';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, create, type ReactTestRenderer } from 'react-test-renderer';
import RecipeScreen from '@/app/(app)/recipe/[id]';
import type { useRecipeShell } from '@/components/recipes/recipe-shell';
import type { MealDTO } from '@/data/meals';
import type { RecipeDTO } from '@/data/recipes';
import { api } from '@/lib/api';
import { ApiError } from '@/lib/errors';
import { closeProduct, useOpenedProduct } from '@/lib/opened-product';

let mockParams: Record<string, string>;
const mockBrowse = jest.fn();
jest.mock('@/lib/api', () => ({ api: { get: jest.fn(), post: jest.fn() }, getBaseUrl: () => '' }));
jest.mock('@/lib/session', () => ({ getSession: () => ({ token: '' }) }));
jest.mock('@/hooks/use-guide', () => ({ useGuide: () => null }));
jest.mock('@/components/guide/guide-bar', () => ({ GuideBar: 'GuideBar' }));
jest.mock('@/hooks/use-today', () => ({ useToday: () => '2026-12-23' }));
jest.mock('react-i18next', () => ({ useTranslation: () => ({ t: (key: string) => key, i18n: { language: 'pl' } }) }));
jest.mock('expo-router', () => ({ useIsFocused: () => true, useLocalSearchParams: () => mockParams, useNavigation: () => ({ setOptions: () => {} }) }));
jest.mock('expo-status-bar', () => ({ StatusBar: 'StatusBar' }));
jest.mock('expo-web-browser', () => ({ openBrowserAsync: (url: string) => mockBrowse(url) }));
jest.mock('react-native-safe-area-context', () => ({ useSafeAreaInsets: () => ({ top: 0, bottom: 0 }) }));
jest.mock('@/hooks/use-styles', () => ({
  createStyles: () => () => ({}), useCard: () => ({}), useColors: () => ({}), useMealColors: () => new Proxy({}, { get: () => ({}) }),
}));
jest.mock('@/lib/haptics', () => ({ haptics: {} }));
jest.mock('@/components/ui/bars', () => ({ BackButton: 'BackButton', CloseButton: 'CloseButton', TopButton: 'TopButton', useTabsBottom: () => 0 }));
jest.mock('@/components/ui/page', () => ({ Page: 'Page', usePageScroll: () => ({ scrolled: { get: () => 0 } }) }));
jest.mock('@/components/ui/veil', () => ({ TopBand: 'TopBand', TopStop: 'TopStop' }));
jest.mock('@/components/native/glass', () => ({ Glass: 'View', NoGlass: ({ children }: { children: unknown }) => children }));
jest.mock('@/components/ui/dish-photo', () => ({ DishPhoto: 'DishPhoto' }));
jest.mock('@/components/ui/empty', () => ({ Empty: 'Empty' }));
jest.mock('@/components/ui/options', () => ({ BigButton: 'BigButton' }));
jest.mock('@/components/ui/pill', () => ({ Pill: 'Pill' }));
let mockShell: ReturnType<typeof useRecipeShell>;
jest.mock('@/components/recipes/recipe-form', () => {
  const { createElement } = jest.requireActual('react');
  const { useRecipeShell: useShell } = jest.requireActual('@/components/recipes/recipe-shell');
  return { RecipeEditor: function MockEditor(props: object) { mockShell = useShell(); return createElement('RecipeEditor', props); } };
});
jest.mock('react-native-keyboard-controller', () => ({
  KeyboardAwareScrollView: 'ScrollView', useReanimatedKeyboardAnimation: () => ({ progress: { get: () => 0 } }),
}));
jest.mock('@/components/recipes/skeletons', () => ({ LinesSkeleton: 'LinesSkeleton' }));
jest.mock('@/components/ui/recipe-photo', () => ({
  RecipePhoto: 'RecipePhoto', useLost: jest.requireActual('@/components/ui/recipe-photo').useLost,
}));
jest.mock('expo-image', () => ({ Image: 'Image' }));
jest.mock('@/components/native/button', () => ({ Button: 'Button' }));
jest.mock('@/components/native/text', () => ({ Text: 'Text' }));
jest.mock('@/components/native/touch', () => ({ Touch: 'Touch' }));
jest.mock('@/components/native/empty-tile', () => ({ EmptyTile: 'EmptyTile', DoneTile: 'DoneTile' }));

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
const texts = () => all('Text').flatMap(({ children }) => children).filter((text) => typeof text === 'string' && text.trim());
const headings = () => all('Text').filter(({ accessibilityRole }) => accessibilityRole === 'header').map(({ children }) => children).slice(1);
const rows = () => all('Pill').map(({ amount }) => amount);
const isWaiting = () => all('LinesSkeleton').length > 0;
const buttons = () => all('BigButton').map(({ text, isOff }) => (isOff ? `(${text})` : text));
const photo = () => all('RecipePhoto')[0]?.recipe.photo_id;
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
    if (path !== '/recipes') return Promise.resolve(path.startsWith('/meals') ? [meal] : [{ product: flour.product, fresh: null, frozen: 0 }]) as never;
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
  expect(photo()).toBe(3);
  expect(rows()).toEqual(['200\u00a0products:measures.g', 'products:measures.to_taste']);
  expect(headings()).toEqual(['ingredients', 'spices']);
  expect(texts()).toEqual(expect.arrayContaining(['Placki', 'Mąka', 'Sól']));
  expect(buttons()).toEqual(['change', 'cook_start']);
});

it('opens the card of a product', async () => {
  let opened: unknown;
  function Opened() {
    opened = useOpenedProduct();
    return null;
  }
  let card!: ReactTestRenderer;
  act(() => { card = create(<Opened />); });
  await open();
  const [row] = screen.root.findAll(({ type, props }) => typeof type !== 'string' && String(props.accessibilityLabel).startsWith('Mąka') && props.onPress);
  act(() => row.props.onPress());
  expect(opened).toEqual({ from: 'recipe', productId: 5, recipeId: 7, ingredientId: 1 });
  act(() => closeProduct());
  act(() => card.unmount());
});

it('has the name from the Menu while the ingredients are still on their way', async () => {
  mockParams = { id: '7', meal: '4', date: '2026-12-23' };
  answer = null;
  await open();
  expect(texts()).toContain('Placki');
  expect(isWaiting()).toBe(true);
  expect(headings()).toEqual([]);
  expect(buttons()).toEqual(['change', '(cook_start)']);
});

it('keeps the name and says what has failed', async () => {
  mockParams = { id: '7', meal: '4', date: '2026-12-23' };
  answer = new ApiError(500, {});
  await open();
  expect(texts()).toEqual(expect.arrayContaining(['Placki', 'one_not_loaded']));
  expect(headings()).not.toContain('ingredients');
});

it('has no headings of parts that a recipe does not have', async () => {
  answer = [{ ...pancakes, ingredients: [], notes: null }];
  await open();
  expect(headings()).toEqual([]);
  expect(buttons()).toEqual(['fill_in']);
  answer = [{ ...pancakes, ingredients: [flour] as never, notes: ' ' }];
  await refresh();
  expect(headings()).toEqual(['ingredients']);
  // There is nothing to cook from.
  expect(buttons()).toEqual(['change']);
  answer = [{ ...pancakes, ingredients: [], notes: '<h2>Ciasto</h2><p>Usmaż.</p>' }];
  await refresh();
  // How to make it is only on the page to cook from.
  expect(headings()).toEqual([]);
  expect(buttons()).toEqual(['change', 'cook_start']);
});

it('is changed on its own page, with the same two buttons', async () => {
  await open();
  await act(async () => all('BigButton')[0].onPress());
  await wait(20);
  expect(all('RecipeEditor')).toMatchObject([{ recipe: { id: 7 } }]);
  expect(buttons()).toEqual(['common:close', 'save']);
  expect(all('BackButton')).toEqual([]);
  await wait(500);
  await act(async () => all('RecipeEditor')[0].onEnd());
  await wait(20);
  expect(all('RecipeEditor')).toEqual([]);
  expect(buttons()).toEqual(['change', 'cook_start']);
});

it('goes back to the saved photo when the new one was not kept', async () => {
  const change = async (photo: string | null) => {
    await act(async () => all('BigButton')[0].onPress());
    await wait(500);
    act(() => mockShell.setEditing({ photo, savedPhoto: 3, Icon: Check, text: 'save', isLocked: false, hasToolbar: false, hasSuggestions: false, onClose: () => {} }));
  };
  const local = () => all('RecipePhoto')[0]?.local;
  await open();
  await change('file:new.jpg');
  expect(local()).toBe('file:new.jpg');
  await act(async () => all('RecipeEditor')[0].onEnd());
  await wait(500);
  expect([photo(), local()]).toEqual([3, undefined]);

  // Given up, and then somebody else adds another one.
  await change('file:given-up.jpg');
  act(() => mockShell.setEditing(undefined));
  await act(async () => all('RecipeEditor')[0].onEnd());
  await wait(500);
  answer = [{ ...pancakes, photo_id: 5 }];
  await refresh();
  expect([photo(), local()]).toEqual([5, undefined]);
  answer = [pancakes];
  await refresh();

  await change('file:new.jpg');
  answer = [{ ...pancakes, photo_id: 8 }];
  await refresh();
  await act(async () => all('RecipeEditor')[0].onEnd());
  await wait(500);
  // Already on the phone, so it does not have to come again.
  expect(local()).toBe('file:new.jpg');
});

it('leads to the page of a recipe that is only a link', async () => {
  answer = [{ ...pancakes, ingredients: [], notes: '<a href="https://example.com/placki">https://example.com/placki</a>' }];
  await open();
  expect(headings()).toEqual([]);
  expect(buttons()).toEqual(['change']);
  const [link] = screen.root.findAll(({ props }) => props.accessibilityRole === 'link' && props.onPress);
  act(() => link.props.onPress());
  expect(mockBrowse).toHaveBeenCalledWith('https://example.com/placki');
});

it('looks like a recipe without a photo when the photo cannot be loaded', async () => {
  await open();
  act(() => all('RecipePhoto')[0].onLost());
  expect(photo()).toBeUndefined();
  expect(all('DishPhoto')).toHaveLength(1);
  // A new one is shown.
  answer = [{ ...pancakes, photo_id: 8 }];
  await refresh();
  expect(photo()).toBe(8);
});

it('says that a recipe is gone only when the server does not have it', async () => {
  // The recipes from before are here, but the fresh ones on their way may have it.
  client.setQueryData(['api', 'recipes'], []);
  void client.prefetchQuery({ queryKey: ['api', 'recipes'], queryFn: () => new Promise(() => {}), staleTime: 0 });
  await open(600);
  expect(all('Empty')).toEqual([]);
  expect(isWaiting()).toBe(true);
});

it('brings a missing recipe back once, however often it is touched, and does not blink meanwhile', async () => {
  jest.mocked(api.post).mockReturnValue(new Promise(() => {}) as never);
  answer = [];
  await open();
  expect(all('Empty')[0].text).toBe('gone');
  const bringBack = () => all('BigButton')[0].onPress();
  await act(async () => bringBack());
  await act(async () => bringBack());
  expect(api.post).toHaveBeenCalledTimes(1);
  answer = null;
  await act(async () => void client.invalidateQueries({ queryKey: ['api', 'recipes'] }));
  expect(all('Empty')[0].text).toBe('gone');
});
