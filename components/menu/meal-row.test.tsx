/// <reference types="jest" />
import { act, create, type ReactTestRenderer } from 'react-test-renderer';
import { MealRow } from '@/components/menu/meal-row';
import type { MealDTO } from '@/data/meals';
import type { MealCategory } from '@/data/recipes';

let mockRecipes: { id: number; photo_id: number | null }[] | undefined;
const mockPush = jest.fn();
const mockPresent = jest.fn();

jest.mock('react-native-reanimated', () => ({ __esModule: true, default: { View: 'AnimatedView' } }));
jest.mock('expo-router', () => ({ useRouter: () => ({ push: mockPush }) }));
jest.mock('@/lib/sheet-context', () => ({ useSheets: () => ({ present: mockPresent }) }));
jest.mock('@/components/menu/day-scroll', () => ({ useAbovePlus: () => ({}) }));
jest.mock('@/components/menu/use-meal-actions', () => ({ useMealActions: () => ({}) }));
jest.mock('@/components/menu/use-meal-changes', () => ({ useMealChanges: () => ({}) }));
jest.mock('@/components/native/row', () => {
  const { createElement } = jest.requireActual('react');
  return { Row: ({ trailing, ...props }: any) => createElement('Row', props, trailing) };
});
jest.mock('@/components/menu/meal-tile', () => ({ MealTile: 'MealTile' }));
jest.mock('@/components/recipes/recipe-photo', () => {
  const { useState } = jest.requireActual('react');
  return {
    RecipePhoto: 'RecipePhoto',
    useLost: () => {
      const [lost, setLost] = useState([]);
      return [lost, (id: number) => setLost([...lost, id])];
    },
  };
});
jest.mock('@/data/meals', () => ({ CATEGORIES: ['breakfast', 'lunch', 'dinner', 'snack', 'baking'] }));
jest.mock('@/data/recipes', () => ({
  useRecipe: (id: number) => ({
    data: mockRecipes?.find((recipe) => recipe.id === id),
    dataUpdatedAt: mockRecipes ? 1 : 0,
  }),
}));
jest.mock('react-i18next', () => ({
  useTranslation: () => ({ t: (key: string) => (key === 'categories.dinner' ? 'Kolacja' : key), i18n: { language: 'pl' } }),
}));

let app: ReactTestRenderer;
const open = (meal: Partial<MealDTO> = {}) =>
  act(async () => {
    const planned = { id: 5, name: 'Pizza', date: '2026-12-24', category: 'dinner' as MealCategory, recipe_id: 1, ...meal };
    app = create(<MealRow meal={planned} isPast={false} day={{} as never} />);
  });
const all = (name: string) => app.root.findAllByType(name as never);

beforeEach(() => {
  jest.clearAllMocks();
  mockRecipes = [{ id: 1, photo_id: 7 }];
});
afterEach(() => act(() => app.unmount()));

it('says the time of the day to a screen reader without writing it', async () => {
  await open();
  expect(all('Row')[0].props).toMatchObject({ name: 'Pizza', spoken: 'kolacja' });
  expect(all('Row')[0].props.detail).toBeUndefined();
});

it('shows the photo of a dish', async () => {
  await open();
  expect(all('RecipePhoto')).toHaveLength(1);
  expect(all('MealTile')).toHaveLength(0);
});

it('has the tile of the time of the day in the place of a photo that is not there', async () => {
  await open({ recipe_id: null });
  expect(all('MealTile')[0].props.category).toBe('dinner');
  act(() => app.unmount());
  mockRecipes = [{ id: 1, photo_id: null }];
  await open();
  expect(all('MealTile')).toHaveLength(1);
  expect(all('RecipePhoto')).toHaveLength(0);
});

it('has the tile also when the photo cannot be loaded', async () => {
  await open();
  await act(async () => all('RecipePhoto')[0].props.onLost());
  expect(all('MealTile')).toHaveLength(1);
  expect(all('RecipePhoto')).toHaveLength(0);
});

it('opens the recipe of a dish, also before the recipes are on the phone', async () => {
  const recipe = { pathname: '/recipe/[id]', params: { id: 1, meal: 5, date: '2026-12-24' } };
  await open();
  act(() => all('Row')[0].props.onPress());
  expect(mockPush).toHaveBeenLastCalledWith(recipe);
  act(() => app.unmount());
  mockRecipes = undefined;
  await open();
  act(() => all('Row')[0].props.onPress());
  expect(mockPush).toHaveBeenCalledTimes(2);
  expect(mockPush).toHaveBeenLastCalledWith(recipe);
  expect(mockPresent).not.toHaveBeenCalled();
});

it('opens what can be done with a dish whose recipe was deleted or that never had one', async () => {
  mockRecipes = [];
  await open();
  act(() => all('Row')[0].props.onPress());
  act(() => app.unmount());
  await open({ recipe_id: null });
  act(() => all('Row')[0].props.onPress());
  expect(mockPresent).toHaveBeenCalledTimes(2);
  expect(mockPush).not.toHaveBeenCalled();
});
