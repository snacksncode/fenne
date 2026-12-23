/// <reference types="jest" />
import { act, create, type ReactTestRenderer } from 'react-test-renderer';
import { PlanFirst, useIsNothingPlanned } from './plan-first';

const mockNavigate = jest.fn();
let mockMeals: object[] | undefined;
let mockProducts: object[] | undefined;
let mockHome: object[] | undefined;
jest.mock('@tanstack/react-query', () => ({ useQuery: () => ({ data: mockMeals }) }));
jest.mock('expo-router', () => ({ useRouter: () => ({ navigate: mockNavigate }) }));
jest.mock('react-i18next', () => ({ useTranslation: () => ({ t: (key: string) => key }) }));
jest.mock('@/components/native/question', () => ({ Question: 'Question' }));
jest.mock('@/data/meals', () => ({ mealsAheadQuery: () => ({}) }));
jest.mock('@/data/products', () => ({ useProducts: () => ({ data: mockProducts }) }));
jest.mock('@/data/home', () => ({ useHome: () => ({ data: mockHome }) }));
jest.mock('@/hooks/use-today', () => ({ useToday: () => '2026-12-23' }));

const salt = { id: 1, remind: true, always_have: false };
const atHome = (expires_on: string) => ({ product: { id: 1 }, fresh: null, since: '2026-12-01', expires_on });

let screen: ReactTestRenderer;
const isNothingPlanned = () => {
  let result: boolean | undefined;
  const Probe = () => {
    result = useIsNothingPlanned();
    return null;
  };
  act(() => {
    create(<Probe />);
  });
  return result;
};

beforeEach(() => {
  jest.useFakeTimers();
  mockNavigate.mockClear();
  mockMeals = [];
  mockProducts = [{ ...salt, remind: false }];
  mockHome = [];
});
afterEach(() => jest.useRealTimers());

it('is sure only without meals and with everything known', () => {
  expect(isNothingPlanned()).toBe(true);
  // Also one on a later day, because the days are changed in the shopping.
  mockMeals = [{ date: '2027-01-20' }];
  expect(isNothingPlanned()).toBe(false);
  mockMeals = undefined;
  expect(isNothingPlanned()).toBe(false);
  mockMeals = [];
  mockHome = undefined;
  expect(isNothingPlanned()).toBe(false);
});

it('lets a reminder open the shopping once its time has passed', () => {
  mockProducts = [salt];
  expect(isNothingPlanned()).toBe(false);
  mockHome = [atHome('2026-12-23')];
  expect(isNothingPlanned()).toBe(false);
  mockHome = [atHome('2026-12-24')];
  expect(isNothingPlanned()).toBe(true);
});

it('leads to the Menu and goes away by itself', async () => {
  const close = jest.fn();
  act(() => {
    screen = create(<PlanFirst onClose={close} />);
  });
  const { answers } = screen.root.findByType('Question' as never).props;
  act(() => answers[0].onPress());
  expect(mockNavigate).toHaveBeenCalledWith('/');
  expect(close).toHaveBeenCalledTimes(1);
  await act(() => jest.advanceTimersByTimeAsync(5000));
  expect(close).toHaveBeenCalledTimes(2);
});
