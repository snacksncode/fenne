import { act, create, type ReactTestRenderer } from 'react-test-renderer';
import type { HouseholdDTO } from '@/data/account';
import { useAisles } from './use-aisles';

let mockHousehold: Partial<HouseholdDTO> | undefined;
jest.mock('react-i18next', () => ({ useTranslation: () => ({ i18n: { language: 'pl' } }) }));
jest.mock('@/data/account', () => ({ useFamily: () => ({ data: mockHousehold }) }));
jest.mock('@/data/products', () => ({
  useCatalog: () => ({ data: { dzialy: ['warzywa', 'pieczywo', 'mieso'].map((id) => ({ id, pl: id, en: '' })) } }),
}));

const Aisles = ({ chosen }: { chosen?: string[] }) => useAisles(chosen).map(({ name }) => name).join(' ');
const order = (household?: Partial<HouseholdDTO>, chosen?: string[]) => {
  mockHousehold = household;
  let screen!: ReactTestRenderer;
  act(() => { screen = create(<Aisles chosen={chosen} />); });
  return screen.toJSON();
};

const learned = ['pieczywo', 'warzywa', 'mieso'];
const own = ['mieso', 'pieczywo', 'warzywa'];

test('the own order of the household comes before the learned one, and that one before the usual one', () => {
  expect(order({ aisle_order: own, learned_aisle_order: learned })).toBe('mieso pieczywo warzywa');
  expect(order({ aisle_order: [], learned_aisle_order: learned })).toBe('pieczywo warzywa mieso');
  expect(order({ aisle_order: [] })).toBe('warzywa pieczywo mieso');
  expect(order()).toBe('warzywa pieczywo mieso');
});

test('while it is being saved, "Automatycznie" already shows the learned order and a moved aisle its new place', () => {
  expect(order({ aisle_order: own, learned_aisle_order: learned }, [])).toBe('pieczywo warzywa mieso');
  expect(order({ aisle_order: [], learned_aisle_order: learned }, own)).toBe('mieso pieczywo warzywa');
});
