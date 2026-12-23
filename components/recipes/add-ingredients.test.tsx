/// <reference types="jest" />
import type { ReactNode } from 'react';
import { act, create, type ReactTestRenderer } from 'react-test-renderer';
import AddIngredientsScreen from '@/app/(app)/add-ingredients';

const mockBack = jest.fn();
const mockChange = jest.fn();
let mockProducts: { data?: unknown[]; error: Error | null; fetchStatus: string };
const mockMilk = { id: 1, name: 'mleko', aisle: 'nabial', unit: 'ml', pack_size: null };
jest.mock('react-i18next', () => ({ useTranslation: () => ({ t: (key: string) => key }) }));
jest.mock('expo-router', () => ({ useRouter: () => ({ back: mockBack }) }));
jest.mock('jotai', () => ({ ...jest.requireActual('jotai'), useAtomValue: () => ({ onChange: mockChange, isOne: true }) }));
jest.mock('@/data/products', () => ({ useProducts: () => mockProducts }));
jest.mock('@/lib/sheet-context', () => ({ useSheets: () => ({ present: jest.fn() }) }));
jest.mock('@/components/products/amounts', () => ({ useAmounts: () => ({ format: () => '' }) }));
jest.mock('@/components/products/use-written-product', () => ({
  useWrittenProduct: (query: string) => ({
    name: query, quantity: 1, unit: null, found: { options: [mockMilk], foundBy: new Map() }, taken: mockMilk, created: { ...mockMilk, id: null },
  }),
}));
jest.mock('@/components/products/found-products', () => ({ FoundProducts: 'FoundProducts' }));
jest.mock('@/components/native/states', () => ({ Pending: 'Pending' }));
jest.mock('@/components/native/skeleton', () => ({ SkeletonRows: 'SkeletonRows' }));
jest.mock('@/components/native/search-page', () => ({
  SearchPage: ({ children, ...props }: { children: ReactNode }) =>
    jest.requireActual('react').createElement('SearchPage', props, children),
}));

let screen: ReactTestRenderer;
const find = (type: string) => screen.root.findAll((node) => String(node.type) === type)[0]?.props;
const open = () => {
  act(() => { screen = create(<AddIngredientsScreen />); });
  act(() => find('SearchPage').onQueryChange('mleko'));
};

beforeEach(() => jest.clearAllMocks());
afterEach(() => act(() => screen.unmount()));

it('offers nothing new until the products are here', () => {
  mockProducts = { error: null, fetchStatus: 'fetching' };
  open();
  expect(find('FoundProducts')).toMatchObject({ found: [], typed: null });
  expect(find('Pending').what).toBe('products_not_loaded');
});

it('still adds what was typed when they could not be loaded', () => {
  mockProducts = { error: new Error(), fetchStatus: 'idle' };
  open();
  expect(find('FoundProducts').typed).not.toBeNull();
  expect(find('Pending')).toBeDefined();
});

it('goes back once, however quickly a product is touched', async () => {
  mockProducts = { data: [mockMilk], error: null, fetchStatus: 'idle' };
  open();
  expect(find('Pending')).toBeUndefined();
  const { onPick } = find('FoundProducts');
  await act(async () => { onPick(mockMilk); onPick(mockMilk); });
  expect(mockBack).toHaveBeenCalledTimes(1);
});
