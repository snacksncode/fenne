/// <reference types="jest" />
import { act, create, type ReactTestRenderer } from 'react-test-renderer';
import AddMealScreen from '@/app/(app)/add-meal';

const mockAdd = jest.fn();
const mockChangeDish = jest.fn();
const mockBack = jest.fn();
let mockLikely: string;
let mockSuggested: { category: string; recipes: { id: number; name: string }[] };
let mockParams: { date: string; meal?: string };
const meal = { id: 5, name: 'Pizza', date: '2026-12-24', category: 'dinner', recipe_id: null };

jest.mock('expo-router', () => ({ useLocalSearchParams: () => mockParams, useRouter: () => ({ back: mockBack }) }));
jest.mock('@/components/menu/use-meal-changes', () => ({ useMealChanges: () => ({ add: mockAdd, changeDish: mockChangeDish }) }));
const mockPresent = jest.fn();
jest.mock('@/lib/sheet-context', () => ({ useSheets: () => ({ present: mockPresent }) }));
jest.mock('@/components/menu/meal-place', () => ({ MealPlace: 'MealPlace' }));
jest.mock('@/components/recipes/dish-picture', () => ({ DishPicture: () => null }));
jest.mock('@/components/native/search-page', () => {
  const { createElement } = jest.requireActual('react');
  return { SearchPage: ({ children, top, ...props }: any) => createElement('SearchPage', props, top, children) };
});
jest.mock('@/components/native/section', () => ({ Section: 'Section' }));
jest.mock('@/components/native/row', () => ({ Row: 'Row' }));
jest.mock('@/components/native/states', () => ({ Pending: 'Pending', Empty: 'Empty', Failed: 'Failed' }));
jest.mock('@/components/native/skeleton', () => ({ SkeletonRows: () => null }));
jest.mock('@/data/meals', () => ({
  CATEGORIES: ['lunch', 'dinner'],
  useMealOfDay: (date: string, id: number) => (id === meal.id ? meal : undefined),
  useLikelyCategory: () => mockLikely,
  useSuggestedRecipes: () => mockSuggested,
}));
jest.mock('@/data/products', () => ({ useProducts: () => ({}), useCatalog: () => ({}) }));
jest.mock('@/data/recipes', () => ({
  useRecipes: () => ({
    data: [
      { id: 1, name: 'Pizza', meal_types: ['lunch'], ingredients: [] },
      { id: 2, name: 'Curry', meal_types: [], ingredients: [{ label: null, product: { name: 'Papryka' } }] },
    ],
  }),
}));
jest.mock('@/hooks/use-today', () => ({ useToday: () => '2026-12-22' }));
jest.mock('react-i18next', () => ({
  useTranslation: () => ({ t: (key: string, { name }: { name?: string } = {}) => (name ? `„${name}”` : key), i18n: { language: 'pl' } }),
}));

let app: ReactTestRenderer;
const page = () => app.root.findByType('SearchPage' as never).props;
const rows = () => app.root.findAllByType('Row' as never).map(({ props }) => props.name);
const type = (text: string) => act(async () => page().onQueryChange(text));
const pick = (name: string) =>
  act(async () => app.root.findAllByType('Row' as never).find(({ props }) => props.name === name)!.props.onPress());
const open = (params: typeof mockParams) =>
  act(async () => {
    mockParams = params;
    app = create(<AddMealScreen />);
  });

beforeEach(() => {
  jest.clearAllMocks();
  mockLikely = 'lunch';
  mockSuggested = { category: 'lunch', recipes: [{ id: 2, name: 'Curry' }] };
});
afterEach(() => act(() => app.unmount()));

it('begins with the best recipe and has what was typed after what was found', async () => {
  await open({ date: '2026-12-24' });
  expect(rows()).toEqual(['Curry', 'Pizza', 'new_recipe']);
  await type('piz');
  expect(rows()).toEqual(['Pizza', '„piz”', 'new_recipe']);
});

it('says by which ingredient a recipe was found, after the ones found by the name', async () => {
  await open({ date: '2026-12-24' });
  await type('p');
  const details = app.root.findAllByType('Row' as never).map(({ props }) => [props.name, props.detail]);
  expect(details.slice(0, 2)).toEqual([
    ['Pizza', ''],
    ['Curry', 'Papryka'],
  ]);
});

it('keeps what was typed when the server does not answer, and closes after a successful try', async () => {
  await open({ date: '2026-12-24' });
  await type('Obiad u mamy');
  mockAdd.mockResolvedValueOnce(false);
  await pick('„Obiad u mamy”');
  expect(mockBack).not.toHaveBeenCalled();
  expect(page().query).toBe('Obiad u mamy');

  mockAdd.mockResolvedValueOnce(true);
  await pick('„Obiad u mamy”');
  expect(mockAdd).toHaveBeenLastCalledWith('Obiad u mamy', { date: '2026-12-24', category: 'lunch', recipe_id: null });
  expect(mockBack).toHaveBeenCalledTimes(1);
});

it('asks for the same meal again after a lost answer, also when another one is likely by then', async () => {
  await open({ date: '2026-12-24' });
  mockAdd.mockResolvedValue(false);
  await pick('Pizza');
  // The server has saved the lunch, and the Menu already knows it.
  mockLikely = 'dinner';
  await act(async () => app.update(<AddMealScreen />));
  await pick('Pizza');
  expect(mockAdd.mock.calls[1]).toEqual(mockAdd.mock.calls[0]);
});

it('keeps the order until there are suggestions for another time', async () => {
  await open({ date: '2026-12-24' });
  await act(async () => app.root.findByType('MealPlace' as never).props.onCategoryChange('dinner'));
  expect(rows()).toEqual(['Curry', 'Pizza', 'new_recipe']);
  mockSuggested = { category: 'dinner', recipes: [{ id: 1, name: 'Pizza' }] };
  await act(async () => app.update(<AddMealScreen />));
  expect(rows()).toEqual(['Pizza', 'Curry', 'new_recipe']);
});

it('adds a meal once when touched twice before the screen is drawn again', async () => {
  await open({ date: '2026-12-24' });
  mockAdd.mockResolvedValue(true);
  const { onPress } = app.root.findAllByType('Row' as never)[0].props;
  await act(async () => {
    onPress();
    onPress();
  });
  expect(mockAdd).toHaveBeenCalledTimes(1);
});

it('leaves other screens alone when it was closed while saving', async () => {
  await open({ date: '2026-12-24' });
  let save!: (isSaved: boolean) => void;
  mockAdd.mockReturnValue(new Promise((resolve) => (save = resolve)));
  await pick('Pizza');
  act(() => app.unmount());
  await act(async () => save(true));
  expect(mockBack).not.toHaveBeenCalled();
});

it('adds a meal once when touched twice', async () => {
  await open({ date: '2026-12-24' });
  let save!: (isSaved: boolean) => void;
  mockAdd.mockReturnValue(new Promise((resolve) => (save = resolve)));
  await pick('Pizza');
  await pick('Pizza');
  await act(async () => save(true));
  expect(mockAdd).toHaveBeenCalledTimes(1);
});

it('adds to another day and time when they are changed', async () => {
  await open({ date: '2026-12-24' });
  const place = () => app.root.findByType('MealPlace' as never).props;
  mockPresent.mockResolvedValueOnce('2026-12-26');
  await act(async () => place().onMove());
  await act(async () => place().onCategoryChange('dinner'));
  expect(place()).toMatchObject({ date: '2026-12-26', category: 'dinner' });
  mockAdd.mockResolvedValueOnce(true);
  await pick('Pizza');
  expect(mockAdd).toHaveBeenLastCalledWith('Pizza', { date: '2026-12-26', category: 'dinner', recipe_id: 1 });
});

it('starts with the name of a meal written by hand and changes that meal', async () => {
  await open({ date: '2026-12-24', meal: '5' });
  expect(page().query).toBe('Pizza');
  mockChangeDish.mockResolvedValueOnce(true);
  await type('Pizza u mamy');
  await pick('„Pizza u mamy”');
  expect(mockChangeDish).toHaveBeenCalledWith(meal, 'Pizza u mamy', null);
  expect(mockBack).toHaveBeenCalled();
});
