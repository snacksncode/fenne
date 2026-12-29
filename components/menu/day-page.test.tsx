/// <reference types="jest" />
import { act, create, type ReactTestRenderer } from 'react-test-renderer';
import { DayPage } from '@/components/menu/day-page';
import type { MealDTO } from '@/data/meals';

let mockRecipes: { id: number }[] | undefined;
const mockAdd = jest.fn();
const onRaise = jest.fn();

jest.mock('react-native-gesture-handler', () => ({ ScrollView: 'ScrollView', RefreshControl: 'RefreshControl' }));
jest.mock('@/components/ui/page', () => ({ usePageScroll: () => ({ scrolled: { get: () => 0 } }) }));
jest.mock('@/components/ui/pull', () => ({ usePull: () => ({}) }));
jest.mock('@/lib/navigation', () => ({ go: { addDish: (...where: unknown[]) => mockAdd(...where) }, useTabAgain: () => {} }));
jest.mock('@/lib/haptics', () => ({ haptics: { tap: () => {} } }));
jest.mock('@/components/ui/timers', () => ({ useTimersHeight: () => 0 }));
jest.mock('@/components/ui/bars', () => ({ useTabsBottom: () => 0 }));
jest.mock('@/components/native/states', () => ({ Failed: 'Failed' }));
jest.mock('@/components/menu/dish-card', () => ({ DishCard: 'DishCard', FreeTime: 'FreeTime', WaitingDish: 'WaitingDish' }));
jest.mock('@/data/meals', () => ({ mealKey: (id: number) => id, CATEGORIES: ['breakfast', 'lunch', 'dinner', 'snack', 'baking'] }));
jest.mock('@/data/recipes', () => ({
  useRecipe: (id: number) => ({ data: mockRecipes?.find((recipe) => recipe.id === id), dataUpdatedAt: mockRecipes ? 1 : 0 }),
}));
jest.mock('@/hooks/use-today', () => ({ useToday: () => '2026-12-22' }));
jest.mock('react-i18next', () => ({ useTranslation: () => ({ t: (key: string) => key, i18n: { language: 'pl' } }) }));

const pizza: MealDTO = { id: 5, name: 'Pizza', date: '2026-12-20', category: 'dinner', recipe_id: 1 };
let app: ReactTestRenderer;
const open = (props: Partial<Parameters<typeof DayPage>[0]>) =>
  act(async () => {
    app = create(<DayPage date="2026-12-20" onRaise={onRaise} {...props} />);
  });
const all = (name: string) => app.root.findAllByType(name as never);
const press = () => {
  for (const { instance } of app.root.findAll((node) => !!node.instance?.measureInWindow)) {
    instance.measureInWindow = (done: (...place: number[]) => void) => done(0, 100, 350, 142);
  }
  return act(async () => all('DishCard')[0]!.props.onPress?.());
};

beforeEach(() => {
  jest.clearAllMocks();
  mockRecipes = [{ id: 1 }];
});
afterEach(() => act(() => app.unmount()));

it('opens the recipe of a dish, also before the recipes are on the phone', async () => {
  await open({ meals: [pizza] });
  await press();
  expect(all('DishCard')[0]!.props.to).toBe(`/recipe/1?meal=${pizza.id}&date=${pizza.date}`);
  act(() => app.unmount());
  mockRecipes = undefined;
  await open({ meals: [pizza] });
  await press();
  expect(all('DishCard')[0]!.props.to).toBe(`/recipe/1?meal=${pizza.id}&date=${pizza.date}`);
  expect(onRaise).not.toHaveBeenCalled();
});

it.each([
  ['whose recipe was deleted', { ...pizza, recipe_id: 9 }],
  ['that is only a name', { ...pizza, recipe_id: null }],
])('opens what can be done with a dish %s', async (_, meal) => {
  await open({ meals: [meal] });
  await press();
  expect(onRaise).toHaveBeenCalledWith(expect.objectContaining({ meal, recipe: undefined, y: 100, height: 142 }));
  expect(all('DishCard')[0]!.props.to).toBeUndefined();
});

const free = () => all('FreeTime').map(({ props }) => props.category);

it('has a place for every main meal that a day does not have yet, in the order of a day', async () => {
  await open({ date: '2026-12-24', meals: [{ ...pizza, category: 'lunch' }, { ...pizza, id: 6, category: 'snack' }] });
  const places = app.root.findAll((node) => ['FreeTime', 'DishCard'].includes(String(node.type))).map(({ props }) => props.category);
  expect(places).toEqual(['breakfast', 'lunch', 'dinner', 'snack']);
  all('FreeTime')[1]!.props.onPress();
  expect(mockAdd).toHaveBeenCalledWith('2026-12-24', { category: 'dinner' });
});

it('does not ask about the rest of a day that is over', async () => {
  await open({ meals: [pizza] });
  expect(free()).toEqual([]);
});

it('tells a day without dishes from one that is not known yet or failed', async () => {
  await open({ meals: [] });
  expect(free()).toEqual(['breakfast', 'lunch', 'dinner']);
  act(() => app.unmount());
  await open({});
  expect(free()).toEqual([]);
  act(() => app.unmount());
  await open({ failure: { error: new Error('down'), retry: () => {} } });
  expect([free().length, all('Failed').length]).toEqual([0, 1]);
});
