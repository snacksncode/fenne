/// <reference types="jest" />
import { Dimensions } from 'react-native';
import { act, create, type ReactTestRenderer } from 'react-test-renderer';
import ArrangeScreen from '@/app/(app)/arrange';
import type { MealDTO } from '@/data/meals';

type Gesture = { onActivate: (event: object) => void; onUpdate: (event: object) => void; onFinalize: () => void };
let mockGestures: Gesture[] = [];
const mockMove = jest.fn(async (_moves: object[]) => true);
const mockMeals: MealDTO[] = [{ id: 1, name: 'Zupa', date: '2026-12-05', category: 'dinner', recipe_id: null }];

jest.mock('react-i18next', () => ({ useTranslation: () => ({ t: (key: string) => key, i18n: { language: 'pl' } }) }));
jest.mock('expo-router', () => ({ useLocalSearchParams: () => ({ date: '2026-12-05' }) }));
jest.mock('react-native-gesture-handler', () => ({
  GestureDetector: 'GestureDetector', useNativeGesture: () => ({}), usePanGesture: (gesture: Gesture) => void mockGestures.push(gesture),
}));
jest.mock('react-native-worklets', () => ({ scheduleOnRN: (run: (...values: unknown[]) => void, ...values: unknown[]) => run(...values) }));
jest.mock('@/hooks/use-meal-changes', () => ({ useMealChanges: () => ({ move: (moves: object[]) => mockMove(moves) }) }));
jest.mock('@/components/menu/use-menu-months', () => ({
  useMenuMonths: () => ({ mealsOf: (day: string) => mockMeals.filter(({ date }) => date === day), failureOf: () => undefined }),
}));
jest.mock('@/components/native/states', () => ({ Failed: 'Failed' }));
jest.mock('@/components/native/text', () => ({ Text: 'Text' }));
jest.mock('@/components/ui/bars', () => ({ CloseButton: 'CloseButton' }));
jest.mock('@/components/ui/footer', () => ({ Footer: 'View' }));
jest.mock('@/components/ui/dish-photo', () => ({ DishPhoto: 'DishPhoto' }));
jest.mock('@/components/ui/options', () => ({ BigButton: 'BigButton' }));
jest.mock('@/components/ui/page', () => ({ PageHeader: 'PageHeader', usePageScroll: () => ({ scrolled: { get: () => 0 } }), usePageTop: () => 100 }));
jest.mock('@/data/meals', () => ({ CATEGORIES: ['breakfast', 'lunch', 'dinner', 'snack'], mealKey: (id: number) => id }));
jest.mock('@/data/recipes', () => ({ useRecipes: () => ({ data: [] }) }));
jest.mock('@/hooks/use-styles', () => ({ useCard: () => ({}), useColors: () => ({}), useMealColors: () => ({ dinner: {} }) }));
jest.mock('@/hooks/use-today', () => ({ useToday: () => '2026-12-04' }));
jest.mock('@/lib/haptics', () => ({ haptics: { select: () => {}, tap: () => {} } }));
jest.mock('@/lib/navigation', () => ({ go: { back: () => {} } }));

/** The least height of a row, and the space between two days. */
const DAY = 66 + 18;

it('leaves the dish on the day under the finger, also when it is let go before the screen is drawn again', async () => {
  // Rows are higher in large text.
  Dimensions.set({ window: { width: 390, height: 844, scale: 3, fontScale: 1 } });
  let app!: ReactTestRenderer;
  act(() => { app = create(<ArrangeScreen />); });
  const drag = (event: (gesture: Gesture) => void) => {
    const [hold] = mockGestures.slice(-2);
    act(() => event(hold!));
  };
  const at = (days: number) => ({ absoluteY: 200 + days * DAY, changeX: 0 });
  drag((hold) => hold.onActivate(at(0)));
  drag((hold) => hold.onUpdate(at(1)));
  drag((hold) => {
    hold.onUpdate(at(2));
    hold.onFinalize();
  });
  await act(async () => app.root.findByType('BigButton' as never).props.onPress());
  expect(mockMove).toHaveBeenCalledWith([{ meal: mockMeals[0], date: '2026-12-07' }]);
  act(() => app.unmount());
});
