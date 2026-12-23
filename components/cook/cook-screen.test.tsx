/// <reference types="jest" />
import type { ReactNode } from 'react';
import { act, create, type ReactTestRenderer } from 'react-test-renderer';
import CookScreen from '@/app/(app)/cook/[id]';

const mockRouter = { back: jest.fn(), push: jest.fn() };
const mockCooking = { isReady: true, steps: [] as object[], index: 0, isLast: true, timers: [], checked: [], finish: jest.fn() };
let mockRecipes: { data?: object[]; isFetching: boolean };
jest.mock('expo-keep-awake', () => ({ useKeepAwake: () => {} }));
jest.mock('expo-web-browser', () => ({ openBrowserAsync: jest.fn() }));
jest.mock('expo-router', () => ({ useRouter: () => mockRouter, useLocalSearchParams: () => ({ id: '7' }) }));
jest.mock('react-i18next', () => ({ useTranslation: () => ({ t: (key: string) => key }) }));
jest.mock('react-native-reanimated', () => ({ useReducedMotion: () => true }));
jest.mock('react-native-safe-area-context', () => ({ useSafeAreaInsets: () => ({ top: 60, bottom: 34 }) }));
jest.mock('@/lib/sheet-context', () => ({ useSheets: () => ({ present: jest.fn() }) }));
jest.mock('@/data/cooking', () => ({ useCooking: () => mockCooking }));
jest.mock('@/data/recipes', () => ({
  useRecipes: () => mockRecipes,
  useRecipe: () => ({ data: mockRecipes.data?.[0] }),
}));
jest.mock('@/components/cook/ingredients', () => ({ CookIngredients: 'CookIngredients' }));
jest.mock('@/components/cook/step', () => ({ Step: 'Step' }));
jest.mock('@/components/cook/timer-pill', () => ({ TimerPill: 'TimerPill' }));
jest.mock('@/components/native/button', () => ({ Button: 'Button' }));
jest.mock('@/components/native/row', () => ({ Row: 'Row' }));
jest.mock('@/components/native/section', () => ({ Section: 'Section' }));
jest.mock('@/components/native/skeleton', () => ({ SkeletonRows: 'SkeletonRows' }));
jest.mock('@/components/native/states', () => ({ Empty: 'Empty', Pending: 'Pending' }));
type PageProps = { footer?: ReactNode; children: ReactNode | ((scroll: object) => ReactNode) };
jest.mock('@/components/native/page', () => ({
  Page: ({ footer, children }: PageProps) => (
    <>
      {typeof children === 'function' ? children({}) : children}
      {footer}
    </>
  ),
}));

let app: ReactTestRenderer;
const open = (recipes: typeof mockRecipes) => {
  mockRecipes = recipes;
  act(() => { app = create(<CookScreen />); });
};
const only = (name: string) => app.root.findAll(({ type }) => String(type) === name)[0]?.props;
beforeEach(() => jest.clearAllMocks());
afterEach(() => act(() => app.unmount()));

it('waits for the recipes and also for one that is not among them yet', () => {
  open({ isFetching: true });
  expect(only('Pending').what).toBe('shopping:cook.not_loaded');
  expect(only('Button').isDisabled).toBe(true);
  act(() => app.unmount());
  open({ data: [], isFetching: true });
  expect(only('Pending')).toBeDefined();
});

it('says that the recipe is gone only when the server has said so', () => {
  open({ data: [], isFetching: false });
  expect(only('Empty').text).toBe('gone');
  expect(only('Button')).toBeUndefined();
});

it('leads from an empty recipe to its edition', () => {
  open({ data: [{ id: 7, name: 'Leczo', notes: null, source_url: null, ingredients: [] }], isFetching: false });
  expect(only('Empty').text).toBe('shopping:cook.empty');
  only('Empty').action.onPress();
  expect(mockRouter.push).toHaveBeenCalledWith('/edit-recipe/7');
});

it('closes only one screen after two quick touches', () => {
  open({ data: [{ id: 7, name: 'Leczo', notes: null, source_url: null, ingredients: [{ id: 1 }] }], isFetching: false });
  const { onPress } = only('Button');
  act(() => {
    onPress();
    onPress();
  });
  expect(mockCooking.finish).toHaveBeenCalledTimes(1);
  expect(mockRouter.back).toHaveBeenCalledTimes(1);
});
