/// <reference types="jest" />
import type { ReactNode } from 'react';
import { act, create, type ReactTestRenderer } from 'react-test-renderer';
import { PlanSheet } from '@/components/recipes/plan-sheet';
import type { RecipeDTO } from '@/data/recipes';

const mockAdd = jest.fn();
let mockMeals: { data?: unknown[]; error: Error | null; refetch: jest.Mock };
jest.mock('react-i18next', () => ({ useTranslation: () => ({ t: (key: string) => key, i18n: { language: 'pl' } }) }));
jest.mock('@/data/meals', () => ({ CATEGORIES: ['lunch'], useMeals: () => mockMeals }));
jest.mock('@/components/menu/use-meal-changes', () => ({ useMealChanges: () => ({ add: mockAdd }) }));
jest.mock('@/lib/sheet-context', () => ({ useSheets: () => ({ dismiss: jest.fn() }) }));
jest.mock('@/lib/haptics', () => ({ haptics: { tap: jest.fn() } }));
jest.mock('@/hooks/use-today', () => ({ useToday: () => '2026-12-23' }));
jest.mock('@/components/menu/date-mark', () => ({ DateMark: 'DateMark' }));
jest.mock('@/components/native/pills', () => ({ Pills: 'Pills' }));
jest.mock('@/components/native/row', () => ({ Row: 'Row' }));
jest.mock('@/components/native/text', () => ({ Text: 'Text' }));
jest.mock('@/components/native/system-icon', () => ({ SystemIcon: 'SystemIcon' }));
jest.mock('@/components/native/states', () => ({ Failed: 'Failed' }));
jest.mock('@/components/native/sheet', () => ({ Sheet: ({ children }: { children: ReactNode }) => children }));

let screen: ReactTestRenderer;
const open = () => act(() => { screen = create(<PlanSheet sheetId="recipe-plan" data={{ recipe: { id: 7, name: 'Placki', meal_types: [] } as unknown as RecipeDTO }} />); });
const failed = () => screen.root.findAll(({ type }) => String(type) === 'Failed');
const day = () =>
  screen.root.findAll(({ props }) => props.accessibilityRole === 'button' && typeof props.onPress === 'function')[0].props;

beforeEach(() => {
  mockAdd.mockReset();
  mockMeals = { data: [], error: null, refetch: jest.fn() };
});
afterEach(() => act(() => screen.unmount()));

it('plans once however quickly the day is touched, and again after a failure', async () => {
  let answer!: (isSaved: boolean) => void;
  mockAdd.mockImplementation(() => new Promise((resolve) => { answer = resolve; }));
  open();
  const { onPress } = day();
  act(() => { onPress(); onPress(); });
  expect(mockAdd).toHaveBeenCalledTimes(1);
  await act(async () => answer(false));
  act(() => day().onPress());
  expect(mockAdd).toHaveBeenCalledTimes(2);
});

it('says when it could not be checked what is planned, and the days still work', () => {
  mockMeals = { error: new Error(), refetch: jest.fn() };
  open();
  expect(failed()).toHaveLength(1);
  expect(day()).toBeDefined();
});
