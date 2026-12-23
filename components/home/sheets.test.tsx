import { act, create, type ReactTestRenderer } from 'react-test-renderer';
import type { HomeItemDTO } from '@/data/home';
import type { ProductDTO } from '@/data/products';
import { AddStock } from './add-stock';
import { AmountSheet } from './amount-sheet';
import { Stock } from './stock';

const mockSetStock = jest.fn();
const mockConfirm = jest.fn();
const mockAdd = jest.fn();
const mockUndo = jest.fn();
const mockCreate = jest.fn();
const mockMerge = jest.fn();
const mockSplit = jest.fn();
const mockShowMessage = jest.fn();
const mockUpdate = jest.fn();
let mockProducts: object[] | undefined = [];
let mockItems: object[] = [];
const mockEggs = { id: 2, name: 'Jajka', names: ['Jajka'], aisle: 'nabial-i-jajka', unit: 'szt.', pack_size: 10 };
const mockProduct = { id: 1, name: 'Mleko', aisle: 'nabial-i-jajka', unit: 'ml', pack_size: 1000 };

jest.mock('react-i18next', () => ({ useTranslation: () => ({ t: (key: string, values?: { name?: string }) => [key, values?.name].filter(Boolean).join(' '), i18n: { language: 'pl' } }) }));
jest.mock('@/data/home', () => ({
  useSetStock: () => mockSetStock,
  useConfirmStock: () => mockConfirm,
  useMoveStock: () => ({}),
  useUndoMovement: () => ({ mutateAsync: mockUndo }),
  useAddStock: () => ({ mutateAsync: mockAdd }),
  useHome: () => ({ data: mockItems }),
  isOnlyFrozen: (item?: HomeItemDTO) => item?.fresh === 0 && item.frozen !== 0,
}));
jest.mock('@/data/products', () => ({
  useCreateProduct: () => ({ mutateAsync: mockCreate }),
  useMergeProducts: () => ({ mutateAsync: mockMerge }),
  useSplitProduct: () => ({ mutateAsync: mockSplit }),
  useUpdateProduct: () => ({ mutateAsync: mockUpdate }),
  useProducts: () => ({ data: mockProducts }),
  useProductIndex: () => jest.requireActual('@/utils/product-search').createProductSearch({
    products: [{ ...mockProduct, names: ['Mleko'], last_bought_at: '2026-12-01' }, mockEggs], catalog: undefined, language: 'pl',
  }),
}));
jest.mock('@/components/products/use-changes', () => ({
  useAttempt: () => (change: () => Promise<unknown>) => change().catch(() => {}),
  useSaveAndClose: () => ({ run: (save: () => unknown) => save(), error: null, setError: () => {}, isSaving: false }),
}));
jest.mock('@/components/home/use-stock-words', () => ({ useStockWords: () => ({
  relative: (day: string) => day, amount: () => '', most: (unit: string) => unit, written: ({ amount, unit }: any) => `${amount} ${unit}`,
}) }));
jest.mock('@/components/home/use-stock-actions', () => ({ useStockActions: () => ({}) }));
jest.mock('@/hooks/use-large-text', () => ({ useLargeText: () => false }));
jest.mock('@/hooks/use-delayed', () => ({ useDelayed: () => false }));
jest.mock('expo-router', () => ({ useLocalSearchParams: () => ({}) }));
jest.mock('@/hooks/use-today', () => ({ useToday: () => '2026-12-04' }));
jest.mock('@/hooks/use-styles', () => ({ createStyles: () => () => ({}) }));
jest.mock('@/lib/message', () => ({ showMessage: (message: object) => mockShowMessage(message) }));
jest.mock('@/lib/sheet-context', () => ({ useSheets: () => ({}) }));
jest.mock('@/components/products/found-products', () => ({ FoundProducts: 'FoundProducts' }));
jest.mock('@/components/native/search-page', () => ({ SearchPage: 'SearchPage' }));
jest.mock('@/components/native/sheet', () => ({ Sheet: 'Sheet' }));
jest.mock('@/components/native/section', () => ({ Section: 'Section' }));
jest.mock('@/components/native/row', () => ({ Row: 'Row' }));
jest.mock('@/components/native/amount-dial', () => ({ AmountDial: 'AmountDial' }));
jest.mock('@/components/native/button', () => ({ Button: 'Button' }));
jest.mock('@/components/native/states', () => ({ Empty: 'Empty', Pending: 'Pending' }));
jest.mock('@/components/native/skeleton', () => ({ SkeletonRows: 'SkeletonRows' }));
jest.mock('@/components/native/text', () => ({ Text: 'Text' }));

let screen: ReactTestRenderer;
const open = (element: React.ReactElement) => act(() => { screen = create(element); });
const find = (type: string) => screen.root.findByType(type as never).props;

const product = mockProduct as ProductDTO;
const item: HomeItemDTO = {
  product, fresh: 1000, frozen: 0, needed: 0, loose: {}, free: 1000,
  since: '2026-11-28', expires_on: null, last_bought_on: '2026-11-28', meals: [],
};
const save = () => act(() => find('Sheet').save.onPress());
/** Without leaving the field, as when the check is touched right after typing. */
const type = (amount: number | null) => act(() => find('AmountDial').onType(amount));

beforeEach(() => {
  jest.resetAllMocks();
  mockProducts = [];
  mockItems = [];
});
afterEach(() => act(() => screen.unmount()));

it('keeps the shown day when only the amount is corrected', () => {
  open(<AmountSheet sheetId="stock-amount" data={{ product, item, purpose: 'fresh' }} />);
  type(500);
  save();
  expect(mockSetStock).toHaveBeenCalledWith(1, { amount: 500, unit: 'ml', since: '2026-11-28' });
});

it('leaves today to the server for something that was not at home', () => {
  open(<AmountSheet sheetId="stock-amount" data={{ product, purpose: 'fresh' }} />);
  type(500);
  save();
  expect(mockSetStock).toHaveBeenCalledWith(1, { amount: 500, unit: 'ml', since: undefined });
});

it('does not save a wrong amount or one that was cleared', () => {
  open(<AmountSheet sheetId="stock-amount" data={{ product, item, purpose: 'fresh' }} />);
  for (const amount of [NaN, null]) {
    type(amount);
    save();
  }
  expect(mockSetStock).not.toHaveBeenCalled();
  expect(mockConfirm).not.toHaveBeenCalled();
});

it('adds something once after a quick second tap and takes it back after a later one', async () => {
  let answer!: (entry: { id: number }) => void;
  mockAdd.mockReturnValue(new Promise((done) => (answer = done)));
  open(<AddStock />);
  const tap = () => find('FoundProducts').onPick(mockProduct);
  await act(async () => {
    tap();
    tap();
  });
  await act(async () => tap());
  expect(mockAdd).toHaveBeenCalledTimes(1);
  await act(async () => answer({ id: 7 }));
  expect(find('FoundProducts').added).toMatchObject([{ option: { name: 'Mleko' }, isPicked: true }]);
  await act(async () => tap());
  expect(mockUndo).toHaveBeenCalledWith({ id: 7, undone: true });
  expect(find('FoundProducts').added).toEqual([]);
});

describe('a name with a typo', () => {
  const zucchini = { ...mockProduct, id: 7, name: 'Cukinia', unit: 'szt.', pack_size: null };
  const typo = { ...zucchini, id: 8, name: 'cukinnia' };
  const names = () => find('FoundProducts').added.map(({ option }: any) => option.name);

  it.each([['the other one', zucchini, typo], ['the new one', typo, zucchini]])('becomes one row when %s stays', async (_, kept, gone) => {
    mockProducts = [zucchini];
    mockCreate.mockResolvedValue({ product: typo, similarId: 7 });
    mockMerge.mockResolvedValue(kept);
    mockAdd.mockResolvedValue({ id: 5 });
    open(<AddStock />);
    await act(async () => find('FoundProducts').onPick({ ...typo, id: null }));
    await act(async () => screen.root.findAllByType('Row' as never)[0].props.onPress());
    expect(names()).toEqual([kept.name]);
    const { text, undo } = mockShowMessage.mock.calls[0][0];
    expect(text).toBe(`products:merge_done ${gone.name}`);
    await act(async () => undo());
    expect(mockSplit).toHaveBeenCalledWith({ id: kept.id, name: gone.name });
    expect(names()).toEqual(['cukinnia']);
  });
});

describe('writing what there is', () => {
  const write = (query: string) => act(() => find('SearchPage').onQueryChange(query));
  const submit = () => act(async () => find('SearchPage').onSubmit());

  it.each([
    ['jajka 4', { product_id: 2, amount: 4, unit: 'szt.' }],
    ['jajka', { product_id: 2, amount: 10, unit: 'szt.' }],
    ['mleko 2 l', { product_id: 1, amount: 2, unit: 'l' }],
    ['mleko 2', { product_id: 1, amount: 2000, unit: 'ml' }],
    ['2 łyżki mleka', { product_id: 1 }],
  ])('reads "%s"', async (query, sent) => {
    mockAdd.mockResolvedValue({ id: 5 });
    open(<AddStock />);
    write(query);
    await submit();
    expect(mockAdd).toHaveBeenCalledWith(sent);
  });

  it('replaces the amount that was just added instead of taking it away', async () => {
    mockAdd.mockResolvedValueOnce({ id: 5 }).mockResolvedValueOnce({ id: 6 });
    open(<AddStock />);
    write('jajka 4');
    await submit();
    write('jajka');
    await submit();
    expect(mockAdd).toHaveBeenCalledTimes(1);
    expect(mockUndo).not.toHaveBeenCalled();
    write('jajka 6');
    await submit();
    expect(mockAdd).toHaveBeenLastCalledWith({ product_id: 2, amount: 6, unit: 'szt.' });
    expect(mockUndo).toHaveBeenCalledWith({ id: 5, undone: true });
    expect(find('FoundProducts').added).toHaveLength(1);
  });

  it('does not add more than anybody has and keeps what was written', async () => {
    open(<AddStock />);
    write('jajka 99999999999999');
    await submit();
    expect(mockAdd).not.toHaveBeenCalled();
    expect(mockShowMessage).toHaveBeenCalledWith({ text: 'at_most' });
    expect(find('SearchPage').query).toBe('jajka 99999999999999');
  });

  it('shows it at once, and after an error takes it back and gives back what was written', async () => {
    let fail!: (error: Error) => void;
    mockAdd.mockReturnValue(new Promise((_, reject) => (fail = reject)));
    open(<AddStock />);
    write('jajka 4');
    await submit();
    expect(find('FoundProducts').added).toMatchObject([{ option: { name: 'Jajka' }, isPicked: true }]);
    await act(async () => fail(new Error()));
    expect(find('FoundProducts').added).toEqual([]);
    expect(find('SearchPage').query).toBe('jajka 4');
    expect(mockShowMessage.mock.calls[0][0].text).toContain('not_added Jajka');
  });

  it('counts something quite new as it was written', async () => {
    const syrup = { ...mockEggs, id: 9, name: 'syrop babci', pack_size: null, catalog_id: null };
    mockCreate.mockResolvedValue({ product: syrup, similarId: null });
    mockUpdate.mockResolvedValue({ ...syrup, unit: 'ml' });
    mockAdd.mockResolvedValue({ id: 5 });
    open(<AddStock />);
    write('syrop babci 2 l');
    await submit();
    expect(mockCreate).toHaveBeenCalledWith('syrop babci');
    expect(mockUpdate).toHaveBeenCalledWith({ id: 9, unit: 'ml' });
    expect(mockAdd).toHaveBeenCalledWith({ product_id: 9, amount: 2, unit: 'l' });
  });

  it('waits for the products instead of calling everything new', () => {
    mockProducts = undefined;
    open(<AddStock />);
    write('mleko');
    expect(find('Pending').what).toBe('products_not_loaded');
    expect(find('SearchPage').onSubmit).toBeUndefined();
  });
});

describe('too much', () => {
  it('is not saved from the sheet', () => {
    open(<AmountSheet sheetId="stock-amount" data={{ product, item, purpose: 'fresh' }} />);
    type(99999999999999);
    save();
    expect(mockSetStock).not.toHaveBeenCalled();
    type(2000);
    save();
    expect(mockSetStock).toHaveBeenCalledTimes(1);
  });

  it('is refused on the screen of the product, which says why', () => {
    open(<Stock product={product} item={item} />);
    act(() => find('AmountDial').onChange(99999999999999));
    expect(mockSetStock).not.toHaveBeenCalled();
    expect(find('AmountDial')).toMatchObject({ value: 1000, error: 'at_most' });
    act(() => find('AmountDial').onChange(500));
    expect(mockSetStock).toHaveBeenCalledTimes(1);
    expect(find('AmountDial').error).toBeNull();
  });

  it('saved earlier, is shown as the most there can be', () => {
    open(<Stock product={product} item={{ ...item, fresh: 99999999999999 }} />);
    expect(find('AmountDial')).toMatchObject({ value: 100000, detail: 'over' });
  });
});
