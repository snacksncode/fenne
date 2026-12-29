/// <reference types="jest" />
import { act, create } from 'react-test-renderer';
import { useIsNothingPlanned } from './use-is-nothing-planned';

let mockMeals: object[] | undefined;
let mockProducts: object[] | undefined;
let mockHome: object[] | undefined;
jest.mock('@/data/meals', () => ({ useMealsAhead: () => ({ data: mockMeals }) }));
jest.mock('@/data/products', () => ({ useProducts: () => ({ data: mockProducts }) }));
jest.mock('@/data/home', () => ({ useHome: () => ({ data: mockHome }) }));
jest.mock('@/hooks/use-today', () => ({ useToday: () => '2026-12-23' }));

const salt = { id: 1, remind: true, always_have: false };
const atHome = (expires_on: string) => ({ product: { id: 1 }, fresh: null, since: '2026-12-01', expires_on });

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
  mockMeals = [];
  mockProducts = [{ ...salt, remind: false }];
  mockHome = [];
});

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
