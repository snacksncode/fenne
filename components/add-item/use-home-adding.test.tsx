/// <reference types="jest" />
import { useEffect } from 'react';
import { act, create, type ReactTestRenderer } from 'react-test-renderer';
import type { ProductOption } from '@/data/products';
import type { Amount } from '@/lib/amount';
import { usualAmount } from './amounts';
import { useHomeAdding } from './use-home-adding';

const mockAdd = jest.fn();
const mockUndo = jest.fn();
const mockCreate = jest.fn();
const mockMerge = jest.fn();
const mockSplit = jest.fn();
const mockShowMessage = jest.fn();
const mockUpdate = jest.fn();
const mockRefresh = jest.fn();
let mockProducts: object[] = [];
let mockItems: object[] = [];
jest.mock('react-i18next', () => ({ useTranslation: () => ({ t: (key: string, values?: { name?: string }) => [key, values?.name].filter(Boolean).join(' ') }) }));
jest.mock('@/data/home', () => ({
  useStockAdding: () => ({ create: mockCreate, setUnit: mockUpdate, add: mockAdd, undo: mockUndo, refresh: mockRefresh }),
  useShownHome: () => ({ data: mockItems }),
}));
jest.mock('@/data/products', () => ({
  useMergeProducts: () => ({ mutateAsync: mockMerge }),
  useSplitProduct: () => ({ mutateAsync: mockSplit }),
  useProducts: () => ({ data: mockProducts }),
}));
jest.mock('@/hooks/use-attempt', () => ({
  useAttempt: () => (change: () => Promise<unknown>) => change().catch(() => {}),
}));
jest.mock('@/lib/message', () => ({
  showMessage: (message: object) => mockShowMessage(message),
  showError: (_: unknown, __: unknown, { what }: { what: string }) => mockShowMessage({ text: `${what} why` }),
}));

const milk: ProductOption = { id: 1, name: 'Mleko', aisle: 'nabial-i-jajka', unit: 'ml', pack_size: 1000 };
const eggs: ProductOption = { id: 2, name: 'Jajka', aisle: 'nabial-i-jajka', unit: 'szt.', pack_size: 10 };
const syrup: ProductOption = { id: null, name: 'syrop babci', aisle: 'inne', unit: 'szt.', pack_size: null };

let app: ReactTestRenderer;
let home: ReturnType<typeof useHomeAdding>;
function Screen() {
  const current = useHomeAdding();
  useEffect(() => {
    home = current;
  });
  return null;
}
const fail = jest.fn();
const put = (option: ProductOption, amount?: Amount, isFrozen = false) =>
  home.adding.put(option, { amountFor: (one) => amount ?? usualAmount(one), isWritten: !!amount, isFrozen }, fail);
const names = () => home.adding.added.map(({ option }) => option.name);

beforeEach(() => {
  jest.resetAllMocks();
  mockProducts = [];
  mockItems = [];
  act(() => { app = create(<Screen />); });
});
afterEach(() => act(() => app.unmount()));

it('adds something once after a quick second touch and takes it back after a later one', async () => {
  let answer!: (entry: { id: number }) => void;
  mockAdd.mockReturnValue(new Promise((done) => (answer = done)));
  await act(async () => {
    expect(put(milk)).toBe(true);
    expect(put(milk)).toBe(false);
  });
  await act(async () => home.adding.takeBack(milk));
  expect(mockAdd).toHaveBeenCalledTimes(1);
  expect(mockUndo).not.toHaveBeenCalled();
  await act(async () => answer({ id: 7 }));
  expect(names()).toEqual(['Mleko']);
  await act(async () => home.adding.takeBack(milk));
  expect(mockUndo).toHaveBeenCalledWith(7);
  expect(names()).toEqual([]);
});

it('sends the amount, "some" without one, and the freezer', async () => {
  mockAdd.mockResolvedValue({ id: 5 });
  await act(async () => void put(milk));
  expect(mockAdd).toHaveBeenLastCalledWith({ product_id: 1, amount: 1000, unit: 'ml' });
  await act(async () => void put(eggs, { count: 4, unit: 'szt.' }, true));
  expect(mockAdd).toHaveBeenLastCalledWith({ product_id: 2, amount: 4, unit: 'szt.', frozen: true });
  await act(async () => void put({ ...milk, id: 3, name: 'Masło', pack_size: null }));
  expect(mockAdd).toHaveBeenLastCalledWith({ product_id: 3 });
});

it('replaces the amount that was just added, and the name alone changes nothing', async () => {
  mockItems = [{ product: { id: 2 } }];
  act(() => app.update(<Screen />));
  mockAdd.mockResolvedValueOnce({ id: 5 }).mockResolvedValueOnce({ id: 6 });
  await act(async () => void put(eggs, { count: 4, unit: 'szt.' }));
  await act(async () => expect(put(eggs)).toBe(true));
  expect(mockAdd).toHaveBeenCalledTimes(1);
  await act(async () => void put(eggs, { count: 6, unit: 'szt.' }));
  // The server takes the first one back only together with writing the second.
  expect(mockUndo).not.toHaveBeenCalled();
  expect(mockAdd).toHaveBeenLastCalledWith({ product_id: 2, amount: 6, unit: 'szt.', replaces: 5 });
  expect(home.adding.added).toMatchObject([{ amount: { count: 6 }, wasThere: true }]);

  mockAdd.mockRejectedValueOnce(new Error());
  await act(async () => void put(eggs, { count: 8, unit: 'szt.' }));
  expect(home.adding.added).toMatchObject([{ amount: { count: 6 }, entry: 6 }]);
});

it('shows it at once, and after an error takes it back and says so', async () => {
  let refuse!: (error: Error) => void;
  mockAdd.mockReturnValue(new Promise((_, reject) => (refuse = reject)));
  await act(async () => void put(eggs));
  expect(names()).toEqual(['Jajka']);
  await act(async () => refuse(new Error()));
  expect(names()).toEqual([]);
  expect(fail).toHaveBeenCalledTimes(1);
  expect(mockShowMessage.mock.calls[0][0].text).toBe('not_added Jajka why');
});

it('counts something quite new as it was written', async () => {
  mockCreate.mockResolvedValue({ product: { ...syrup, id: 9, catalog_id: null }, similarId: null });
  mockUpdate.mockResolvedValue({ ...syrup, id: 9, unit: 'ml' });
  mockAdd.mockResolvedValue({ id: 5 });
  await act(async () => void put(syrup, { count: 2, unit: 'l' }));
  expect(mockCreate).toHaveBeenCalledWith(expect.objectContaining({ name: 'syrop babci', aisle: expect.any(String) }));
  expect(mockUpdate).toHaveBeenCalledWith(9, 'ml');
  expect(mockAdd).toHaveBeenCalledWith({ product_id: 9, amount: 2000, unit: 'ml' });
  expect(home.adding.added).toMatchObject([{ option: { id: 9 } }]);
  expect(mockRefresh.mock.calls).toEqual([[true]]);
});

it('refreshes once also when a new product was made and the rest has failed', async () => {
  mockCreate.mockResolvedValue({ product: { ...syrup, id: 9, catalog_id: null }, similarId: null });
  mockAdd.mockRejectedValue(new Error());
  await act(async () => void put(syrup));
  expect(names()).toEqual([]);
  expect(mockRefresh.mock.calls).toEqual([[true]]);
});

it('remembers that something was not at home before, also when it is added again', async () => {
  mockAdd.mockResolvedValue({ id: 5 });
  await act(async () => void put(eggs));
  await act(async () => home.adding.takeBack(eggs));
  // What is at home has not been fetched again yet.
  mockItems = [{ product: { id: 2 } }];
  act(() => app.update(<Screen />));
  await act(async () => void put(eggs));
  expect(home.adding.added).toMatchObject([{ wasThere: false }]);
});

describe('a name with a typo', () => {
  const zucchini = { ...milk, id: 7, name: 'Cukinia', unit: 'szt.' as const, pack_size: null };
  const typo = { ...zucchini, id: 8, name: 'cukinnia', catalog_id: null };

  it.each([['the other one', zucchini, typo], ['the new one', typo, zucchini]])('becomes one thing when %s stays', async (_, kept, gone) => {
    mockProducts = [zucchini];
    act(() => app.update(<Screen />));
    mockCreate.mockResolvedValue({ product: typo, similarId: 7 });
    mockMerge.mockResolvedValue(kept);
    mockAdd.mockResolvedValue({ id: 5 });
    await act(async () => void put({ ...typo, id: null }));
    expect(home.similar).toMatchObject({ added: typo, other: zucchini });
    await act(async () => home.combine());
    expect(home.similar).toBeNull();
    expect(names()).toEqual([kept.name]);
    const { text, undo } = mockShowMessage.mock.calls[0][0];
    expect(text).toBe(`products:merge_done ${gone.name}`);
    await act(async () => undo());
    expect(mockSplit).toHaveBeenCalledWith({ id: kept.id, name: gone.name });
    expect(names()).toEqual(['cukinnia']);
  });
});
