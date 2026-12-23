import { act, create, type ReactTestRenderer } from 'react-test-renderer';
import type { HomeItemDTO } from '@/data/home';
import type { ProductDTO } from '@/data/products';
import { AddStock } from './add-stock';
import { AmountSheet } from './amount-sheet';

const mockSetStock = jest.fn();
const mockConfirm = jest.fn();
const mockAdd = jest.fn();
const mockUndo = jest.fn();
const mockProduct = { id: 1, name: 'Mleko', aisle: 'nabial-i-jajka', unit: 'ml', pack_size: 1000 };

jest.mock('react-i18next', () => ({ useTranslation: () => ({ t: (key: string) => key, i18n: { language: 'pl' } }) }));
jest.mock('@/data/home', () => ({
  useSetStock: () => mockSetStock,
  useConfirmStock: () => mockConfirm,
  useMoveStock: () => ({}),
  useUndoMovement: () => ({ mutateAsync: mockUndo }),
  useAddStock: () => ({ mutateAsync: mockAdd }),
  useHome: () => ({ data: [] }),
}));
jest.mock('@/data/products', () => ({
  useCreateProduct: () => ({}),
  useMergeProducts: () => ({}),
  useSplitProduct: () => ({}),
  useProducts: () => ({ data: [] }),
  useProductSearch: () => ({ options: [mockProduct], foundBy: new Map(), typed: null, isNew: false }),
}));
jest.mock('@/components/products/use-changes', () => ({
  useAttempt: () => (change: () => Promise<unknown>) => change().catch(() => {}),
  useSaveAndClose: () => ({ run: (save: () => unknown) => save(), error: null, setError: () => {}, isSaving: false }),
}));
jest.mock('@/components/home/use-stock-words', () => ({ useStockWords: () => ({ relative: (day: string) => day }) }));
jest.mock('@/hooks/use-today', () => ({ useToday: () => '2026-12-04' }));
jest.mock('@/hooks/use-styles', () => ({ createStyles: () => () => ({}) }));
jest.mock('@/lib/message', () => ({ showMessage: () => {} }));
jest.mock('@/lib/sheet-context', () => ({ useSheets: () => ({}) }));
jest.mock('@/components/products/found-products', () => ({ FoundProducts: 'FoundProducts' }));
jest.mock('@/components/native/search-page', () => ({ SearchPage: 'SearchPage' }));
jest.mock('@/components/native/sheet', () => ({ Sheet: 'Sheet' }));
jest.mock('@/components/native/section', () => ({ Section: 'Section' }));
jest.mock('@/components/native/row', () => ({ Row: 'Row' }));
jest.mock('@/components/native/amount-dial', () => ({ AmountDial: 'AmountDial' }));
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

beforeEach(() => jest.clearAllMocks());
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
