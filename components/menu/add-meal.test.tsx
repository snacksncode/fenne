/// <reference types="jest" />
import { act, create, type ReactTestRenderer } from 'react-test-renderer';
import AddMealScreen from '@/app/(app)/add-meal';
import type { DishGroup } from '@/components/recipes/recipe-groups';
import type { FoundRecipe } from '@/components/recipes/search';

const mockAdd = jest.fn();
const mockChangeDish = jest.fn();
const mockBack = jest.fn();
const mockNewDish = jest.fn();
let mockLikely: string;
let mockSuggested: { category: string; recipes: { id: number; name: string }[] } | null;
let mockParams: { date: string; replace?: string };
const recipe = (id: number, name: string, meal_types: string[], product = 'Mąka') =>
  ({ id, name, meal_types, ingredients: [{ label: null, product: { name: product } }] });
const recipes = [recipe(1, 'Pizza', ['lunch']), recipe(2, 'Curry', ['lunch', 'dinner'], 'Papryka'), recipe(3, 'Tosty', ['breakfast']), recipe(4, 'Racuchy', [])];
let mockRecipes: typeof recipes;
const meal = { id: 5, name: 'Pizza u mamy', date: '2026-12-24', category: 'dinner', recipe_id: null };

jest.mock('expo-router', () => ({ useLocalSearchParams: () => mockParams, useNavigation: () => ({ addListener: () => () => {} }), Link: () => null }));
jest.mock('@/lib/navigation', () => ({ go: { back: () => mockBack(), newDish: (...dish: unknown[]) => mockNewDish(...dish) } }));
jest.mock('@/lib/haptics', () => ({ haptics: { select: () => {}, done: () => {} } }));
jest.mock('@/hooks/use-meal-changes', () => ({ useMealChanges: () => ({ add: mockAdd, changeDish: mockChangeDish }) }));
jest.mock('react-native-safe-area-context', () => ({ useSafeAreaInsets: () => ({ top: 0, bottom: 0 }) }));
jest.mock('@/hooks/use-focus-on-open', () => ({ useFocusOnOpen: () => {} }));
jest.mock('@/components/ui/bars', () => ({ Dock: 'View', GlassField: 'GlassField', useDockDrop: () => 0, useDockHeight: () => 0 }));
jest.mock('@/components/ui/sheet-screen', () => ({ SheetHeader: 'SheetHeader' }));
jest.mock('@/components/recipes/recipe-pages', () => ({
  RecipePages: ({ children, ...props }: { times: object[]; chosen: number; children: (time: object, page: object, isInView: boolean) => object }) => {
    const { createElement } = jest.requireActual<typeof import('react')>('react');
    return createElement('RecipePages', props, children(props.times[props.chosen]!, {}, true) as never);
  },
}));
jest.mock('@/components/recipes/time-strip', () => ({ TimeBar: 'TimeBar' }));
jest.mock('expo-secure-store', () => ({ getItem: () => null }));
jest.mock('@/components/recipes/skeletons', () => ({ CardsSkeleton: 'CardsSkeleton' }));
jest.mock('@/components/recipes/recipe-list', () => ({
  RecipeList: ({ empty, after, ...props }: { groups: DishGroup[]; empty?: object; after?: object }) => {
    const { createElement } = jest.requireActual<typeof import('react')>('react');
    return createElement('RecipeList', props, props.groups.some(({ items }) => items.length > 0) ? null : (empty as never), after as never);
  },
}));
jest.mock('@/components/add-meal/new-dish', () => ({ NewDish: 'NewDish' }));
jest.mock('@/components/native/states', () => ({ Pending: 'Pending' }));
jest.mock('@/data/meals', () => ({
  CATEGORIES: ['breakfast', 'lunch', 'dinner', 'snack', 'baking'],
  useMealOfDay: (date: string, id: number) => (id === meal.id ? meal : undefined),
  useLikelyCategory: () => mockLikely,
  useSuggestedRecipes: () => mockSuggested,
}));
jest.mock('@/data/products', () => ({ useProducts: () => ({}), useCatalog: () => ({}) }));
jest.mock('@/data/recipes', () => ({ useRecipes: () => ({ data: mockRecipes }) }));
jest.mock('@/components/recipes/first-recipe', () => ({ FirstRecipe: 'FirstRecipe' }));
jest.mock('@/hooks/use-today', () => ({ useToday: () => '2026-12-22' }));
jest.mock('react-i18next', () => ({
  useTranslation: () => ({ t: (key: string, { name }: { name?: string } = {}) => (name ? `${key} ${name}` : key), i18n: { language: 'pl' } }),
}));

let app: ReactTestRenderer;
const all = (type: string) => app.root.findAll((node) => String(node.type) === type).map(({ props }) => props);
const box = () => all('RecipeList')[0]!;
const items = (): FoundRecipe[] => box().groups.flatMap((group: DishGroup) => group.items);
const nameOf = ({ recipe, ingredients }: FoundRecipe) => [recipe.name, ...ingredients].join(', ');
const newDish = () => all('NewDish')[0];
const rows = () => items().map(nameOf);
const field = () => app.root.findByType('GlassField' as never).props;
const write = (text: string) => act(async () => field().onChange(text));
const pick = (name: string) => act(async () => box().onPick(items().find((item) => nameOf(item) === name)!.recipe));
const pages = () => all('RecipePages')[0]!;
const chooseTime = (name: string) => act(async () => all('TimeBar')[0]!.onChoose(pages().times.findIndex(({ value }: { value: string }) => value === name)));
const open = (params: typeof mockParams) =>
  act(async () => {
    mockParams = params;
    app = create(<AddMealScreen />);
  });

beforeEach(() => {
  jest.clearAllMocks();
  mockRecipes = recipes;
  mockLikely = 'lunch';
  mockSuggested = { category: 'lunch', recipes: [{ id: 2, name: 'Curry' }] };
});
afterEach(() => act(() => app.unmount()));

it('begins with the suggestions and has the rest for the time after them', async () => {
  await open({ date: '2026-12-24' });
  expect(rows()).toEqual(['Curry', 'Pizza', 'Racuchy']);
});

it('has all recipes when none is for the time, and nothing until the suggestions are known', async () => {
  mockSuggested = { category: 'baking', recipes: [] };
  mockRecipes = recipes.slice(0, 3);
  await open({ date: '2026-12-24' });
  expect(rows()).toEqual(['Pizza', 'Curry', 'Tosty']);
  act(() => app.unmount());
  mockSuggested = null;
  await open({ date: '2026-12-24' });
  expect(rows()).toEqual([]);
});

it('finds every recipe, the ones for the time first, and adds what was written', async () => {
  mockLikely = 'breakfast';
  await open({ date: '2026-12-24' });
  await write('p');
  expect(rows()).toEqual(['Pizza', 'Curry, Papryka']);
  expect(newDish()).toMatchObject({ title: 'common:add_named p', isUnder: true });
  await write('pizza');
  expect(rows()).toEqual(['Pizza']);
  expect(newDish()).toBeUndefined();
});

it('closes at once, before the server answers, and a failure is told in the Menu', async () => {
  await open({ date: '2026-12-24' });
  await write('Obiad u mamy');
  mockAdd.mockReturnValue(new Promise(() => {}));
  await act(async () => newDish()!.onWithout());
  expect(mockAdd).toHaveBeenCalledWith('Obiad u mamy', { date: '2026-12-24', category: 'lunch', recipe_id: null }, '/');
  expect(mockBack).toHaveBeenCalledTimes(1);
});

it('keeps the order until there are suggestions for another time', async () => {
  await open({ date: '2026-12-24' });
  await chooseTime('dinner');
  expect(rows()).toEqual(['Curry', 'Pizza', 'Racuchy']);
  mockSuggested = { category: 'dinner', recipes: [{ id: 4, name: 'Racuchy' }] };
  await act(async () => app.update(<AddMealScreen />));
  expect(rows()).toEqual(['Racuchy', 'Curry']);
  await pick('Curry');
  expect(mockAdd).toHaveBeenLastCalledWith('Curry', { date: '2026-12-24', category: 'dinner', recipe_id: 2 }, '/');
});

it('adds a meal once when touched twice before the screen is drawn again', async () => {
  await open({ date: '2026-12-24' });
  mockAdd.mockResolvedValue(true);
  const { onPick } = box();
  const first = items()[0]!.recipe;
  await act(async () => {
    onPick(first);
    onPick(first);
  });
  expect(mockAdd).toHaveBeenCalledTimes(1);
});

it('puts another dish in the place of a planned one', async () => {
  await open({ date: '2026-12-24', replace: '5' });
  mockChangeDish.mockResolvedValue(true);
  await write('Pizza');
  await pick('Pizza');
  expect(mockChangeDish).toHaveBeenCalledWith(meal, { name: 'Pizza', recipe_id: 1, category: 'dinner' }, '/');
  expect(mockBack).toHaveBeenCalled();
});

it('begins with the first recipe instead of a keyboard while there are none, and still takes a name', async () => {
  mockRecipes = [];
  await open({ date: '2026-12-24' });
  expect(app.root.findAllByType('FirstRecipe' as never)).toHaveLength(1);
  expect(field().isFocused).toBe(false);
  await write('Obiad u mamy');
  expect(app.root.findAllByType('FirstRecipe' as never)).toHaveLength(0);
  expect(newDish()).toMatchObject({ title: 'common:add_named Obiad u mamy', isUnder: false });
});

it('begins a new recipe for the day, or for the place of a planned dish', async () => {
  await open({ date: '2026-12-24' });
  await write('Rosół');
  act(() => newDish()!.onWithRecipe());
  expect(mockNewDish).toHaveBeenLastCalledWith('Rosół', { date: '2026-12-24', category: 'lunch', replace: undefined });
  act(() => app.unmount());
  await open({ date: '2026-12-24', replace: '5' });
  await write('Rosół');
  expect(newDish()!.title).toBe('change_to Rosół');
  act(() => newDish()!.onWithRecipe());
  expect(mockNewDish).toHaveBeenLastCalledWith('Rosół', { date: '2026-12-24', category: 'dinner', replace: '5' });
  expect(mockAdd).not.toHaveBeenCalled();
});
