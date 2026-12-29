import { createElement } from 'react';
import { act, create, type ReactTestRenderer } from 'react-test-renderer';
import { useGuide } from '@/hooks/use-guide';
import { finishGuide, startGuide, stopGuide } from '@/lib/guide';

let mockRecipes: { id: number }[] | undefined;
let mockMeals: { recipe_id: number | null }[] | undefined;

jest.mock('expo-secure-store', () => {
  const mockSaved = new Map<string, string>();
  return {
    mockSaved,
    getItem: (key: string) => mockSaved.get(key) ?? null,
    setItem: (key: string, value: string) => mockSaved.set(key, value),
    deleteItemAsync: async (key: string) => mockSaved.delete(key),
  };
});
jest.mock('@/data/meals', () => ({ useMealsAhead: () => ({ data: mockMeals }) }));
jest.mock('@/data/recipes', () => ({ useRecipes: () => ({ data: mockRecipes }) }));
jest.mock('@/hooks/use-today', () => ({ useToday: () => '2026-12-26' }));

const { mockSaved } = jest.requireMock('expo-secure-store');
let screen: ReactTestRenderer;
const Screen = () => createElement('Guide', { guide: useGuide() });
const look = () => act(() => { screen = create(<Screen />); });
const guide = () => screen.root.findByType('Guide' as never).props.guide;

beforeEach(() => {
  jest.useFakeTimers();
  mockRecipes = [];
  mockMeals = [];
});
afterEach(() => {
  act(() => { stopGuide(); screen.unmount(); });
  jest.useRealTimers();
});

test('goes from a recipe through the Menu to the List, as far as there really is something', () => {
  startGuide();
  look();
  expect(guide()).toEqual({ step: 'recipe', recipe: undefined });

  mockRecipes = [{ id: 1 }, { id: 2 }];
  // A dish that is only a name has nothing to buy.
  mockMeals = [{ recipe_id: null }];
  look();
  expect(guide()).toEqual({ step: 'plan', recipe: { id: 2 } });

  mockMeals = [{ recipe_id: 1 }];
  look();
  expect(guide()).toEqual({ step: 'shop', recipe: { id: 1 } });

  act(finishGuide);
  expect(guide()?.step).toBe('done');
  expect(mockSaved.size).toBe(0);
  act(() => jest.runAllTimers());
  expect(guide()).toBeNull();
});

test('is only for somebody new, and can be closed for good', () => {
  look();
  expect(guide()).toBeNull();
  // Everybody else shops without any of it.
  act(finishGuide);
  expect(guide()).toBeNull();

  act(startGuide);
  expect(guide()?.step).toBe('recipe');
  act(stopGuide);
  expect(guide()).toBeNull();
  expect(mockSaved.size).toBe(0);
});

test('waits until it is known what there is', () => {
  mockRecipes = undefined;
  startGuide();
  look();
  expect(guide()).toBeNull();
});
