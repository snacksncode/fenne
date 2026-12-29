/// <reference types="jest" />
import { act, create, type ReactTestRenderer } from 'react-test-renderer';
import CookScreen from '@/app/(app)/cook/[id]';

const mockRouter = { back: jest.fn(), push: jest.fn(), replace: jest.fn() };
const mockCooking = { isReady: true, timers: [], start: jest.fn(() => true) };
let mockRecipes: { data?: object[]; isFetching: boolean };
jest.mock('expo-keep-awake', () => ({ useKeepAwake: () => {} }));
jest.mock('expo-web-browser', () => ({ openBrowserAsync: jest.fn() }));
jest.mock('expo-router', () => ({
  router: { back: () => mockRouter.back(), push: (to: string) => mockRouter.push(to), replace: (to: string) => mockRouter.replace(to) }, useLocalSearchParams: () => ({ id: '7' }),
}));
jest.mock('react-i18next', () => ({ useTranslation: () => ({ t: (key: string) => key }) }));
jest.mock('react-native-safe-area-context', () => ({ useSafeAreaInsets: () => ({ top: 60, bottom: 34 }) }));
jest.mock('@/hooks/use-styles', () => ({ useColors: () => ({}) }));
jest.mock('@/data/cooking', () => ({ useCooking: () => mockCooking }));
jest.mock('@/data/recipes', () => ({
  useRecipes: () => mockRecipes,
  useRecipe: () => ({ data: mockRecipes.data?.[0] }),
  recipePicture: (id: number, key: string) => ({ uri: `${id}/${key}` }),
}));
jest.mock('@/components/recipes/ingredient-lines', () => ({ IngredientLines: 'IngredientLines' }));
jest.mock('@/components/cook/cook-text', () => ({ CookParagraph: 'CookParagraph', CookTips: 'View' }));
jest.mock('@/components/recipes/text-picture', () => ({ TextPicture: 'TextPicture' }));
jest.mock('@/components/ui/timers', () => ({ Timers: 'Timers', useTimersHeight: () => 0 }));
jest.mock('@/lib/haptics', () => ({ haptics: { tap: () => {} } }));
jest.mock('@/components/recipes/source-link', () => ({ SourceLink: 'SourceLink' }));
jest.mock('@/components/ui/group-title', () => ({ GroupTitle: 'GroupTitle' }));
jest.mock('@/components/recipes/skeletons', () => ({ LinesSkeleton: 'LinesSkeleton' }));
jest.mock('@/components/native/states', () => ({ Pending: 'Pending' }));
jest.mock('@/components/native/text', () => ({ Text: 'Text' }));
jest.mock('@/components/ui/bars', () => ({ CloseButton: 'CloseButton', useTabsBottom: () => 0 }));
jest.mock('@/components/ui/empty', () => ({ Empty: 'Empty' }));
jest.mock('@/components/ui/options', () => ({ BigButton: 'BigButton' }));
jest.mock('@/components/ui/page', () => ({ PageHeader: 'PageHeader', usePageScroll: () => ({}), usePageTop: () => 0 }));

let app: ReactTestRenderer;
const open = (recipes: typeof mockRecipes) => {
  mockRecipes = recipes;
  act(() => { app = create(<CookScreen />); });
};
const all = (name: string) => app.root.findAll(({ type }) => String(type) === name).map(({ props }) => props);
const only = (name: string) => all(name)[0];
const leczo = { id: 7, name: 'Leczo', notes: null, source_url: null, meal_types: [], ingredients: [{ id: 1, label: null, product: { name: 'Papryka' } }] };
beforeEach(() => jest.clearAllMocks());
afterEach(() => act(() => app.unmount()));

it('waits for the recipes and also for one that is not among them yet', () => {
  open({ isFetching: true });
  expect(only('Pending').what).toBe('shopping:cook.not_loaded');
  act(() => app.unmount());
  open({ data: [], isFetching: true });
  expect(only('Pending')).toBeDefined();
});

it('says that the recipe is gone only when the server has said so', () => {
  open({ data: [], isFetching: false });
  expect(only('Empty').text).toBe('gone');
  expect(only('BigButton')).toBeUndefined();
});

it('leads from an empty recipe to its edition', () => {
  open({ data: [{ ...leczo, ingredients: [] }], isFetching: false });
  expect(only('Empty').text).toBe('shopping:cook.empty');
  only('BigButton').onPress();
  expect(mockRouter.push).toHaveBeenCalledWith('/edit-recipe/7');
});

it('has everything on one page: the ingredients, the whole text with its notes, and where it comes from', () => {
  const notes = '<h2>Sos</h2><p>Duś paprykę.</p><blockquote>Krótko.</blockquote><img src="2" width="1200" height="800"><h2>Notatki</h2><p>Na 4 porcje</p>';
  open({ data: [{ ...leczo, notes, source_url: 'https://example.com' }], isFetching: false });
  expect(only('IngredientLines').recipe.ingredients).toEqual(leczo.ingredients);
  expect(all('CookParagraph').map(({ paragraph }) => paragraph.text)).toEqual(['Sos', 'Duś paprykę.', 'Krótko.', 'Notatki', 'Na 4 porcje']);
  expect(all('TextPicture')).toEqual([{ source: { uri: '7/2' }, size: { width: 1200, height: 800 } }]);
  expect(only('SourceLink').url).toBe('https://example.com');
  expect(only('Empty')).toBeUndefined();
});

it('starts a timer in its paragraph', () => {
  open({ data: [{ ...leczo, notes: '<p>Duś 5 min.</p>' }], isFetching: false });
  const { paragraph, onTimer } = only('CookParagraph');
  act(() => onTimer(paragraph.timers[0]));
  expect(mockCooking.start).toHaveBeenCalledWith(paragraph, paragraph.timers[0]);
});

it('goes from the timer of another dish to its cooking', () => {
  open({ data: [{ ...leczo, notes: '<p>Duś 5 min.</p>' }], isFetching: false });
  only('Timers').onOpen({ recipe: { id: 7 }, paragraph: 'Duś 5 min.' });
  expect(mockRouter.replace).not.toHaveBeenCalled();
  only('Timers').onOpen({ id: 'a1', recipe: { id: 8 }, paragraph: 'Gotuj.' });
  expect(mockRouter.replace).toHaveBeenCalledWith('/cook/8?timer=a1');
});
