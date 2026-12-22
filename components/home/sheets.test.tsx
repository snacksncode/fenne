import { act, create, type ReactTestRenderer } from 'react-test-renderer';
import type { HomeItemDTO } from '@/data/home';
import type { ProductDTO } from '@/data/products';
import { AddStockSheet } from './add-sheet';
import { AmountSheet } from './amount-sheet';

const mockSetStock = jest.fn((..._: unknown[]) => () => {});
const mockConfirm = jest.fn((..._: unknown[]) => () => {});
const mockAdd = jest.fn();
const mockProduct = { id: 1, name: 'Mleko', aisle: 'nabial-i-jajka', unit: 'ml', pack_size: 1000 };

jest.mock('react-i18next', () => ({ useTranslation: () => ({ t: (key: string) => key, i18n: { language: 'pl' } }) }));
jest.mock('@/data/home', () => ({
  useSetStock: () => mockSetStock,
  useConfirmStock: () => mockConfirm,
  useMoveStock: () => ({}),
  useUndoMovement: () => ({}),
  useAddStock: () => ({ mutateAsync: mockAdd }),
  useHome: () => ({ data: [] }),
}));
jest.mock('@/data/products', () => ({
  useCreateProduct: () => ({}),
  useMergeProducts: () => ({}),
  useSplitProduct: () => ({}),
  useProducts: () => ({ data: [] }),
  useProductSearch: () => ({ options: [mockProduct], typed: null, isNew: false }),
}));
jest.mock('@/components/products/use-changes', () => ({
  useAttempt: () => (change: () => Promise<unknown>) => change().catch(() => {}),
  useSaveAndClose: () => ({ run: (save: () => unknown) => save(), error: null, setError: () => {}, isSaving: false }),
}));
jest.mock('@/components/home/use-stock-words', () => ({ useStockWords: () => ({ relative: (day: string) => day }) }));
jest.mock('@/hooks/use-today', () => ({ useToday: () => '2026-12-04' }));
jest.mock('@/lib/message', () => ({ showMessage: () => {} }));
jest.mock('@/components/product-search/product-search', () => ({ ProductSearch: 'ProductSearch' }));
jest.mock('@/components/calendar/calendar', () => ({ Calendar: 'Calendar' }));
jest.mock('@/components/ui/sheet', () => ({
  Sheet: ({ children, footer }: { children: React.ReactNode; footer?: React.ReactNode }) => [children, footer],
}));
jest.mock('@/components/ui/setting-row', () => ({ SettingRow: ({ children }: { children: React.ReactNode }) => children }));
jest.mock('@/components/ui/button', () => ({ Button: 'Button' }));
jest.mock('@/components/ui/icon-button', () => ({ IconButton: 'IconButton' }));
jest.mock('@/components/ui/text', () => ({ Text: 'Text' }));
jest.mock('@/components/ui/text-field', () => ({ TextField: 'TextField' }));

let sheet: ReactTestRenderer;
const open = (element: React.ReactElement) => act(() => { sheet = create(element); });
const find = (type: string) => sheet.root.findByType(type as never).props;

const product = mockProduct as ProductDTO;
const item: HomeItemDTO = {
  product, fresh: 1000, frozen: 0, needed: 0, loose: {}, free: 1000,
  since: '2026-11-28', expires_on: null, last_bought_on: '2026-11-28', meals: [],
};
const save = () => act(() => sheet.root.findByProps({ title: 'products:save' }).props.onPress());
const write = (text: string) => act(() => find('TextField').onChangeText(text));

beforeEach(() => jest.clearAllMocks());
afterEach(() => act(() => sheet.unmount()));

it('keeps the shown day when only the amount is corrected', () => {
  open(<AmountSheet sheetId="stock-amount" data={{ product, item, purpose: 'fresh' }} />);
  write('500');
  save();
  expect(mockSetStock).toHaveBeenCalledWith(1, { amount: 500, unit: 'ml', since: '2026-11-28' });
});

it('leaves today to the server for something that was not at home', () => {
  open(<AmountSheet sheetId="stock-amount" data={{ product, purpose: 'fresh' }} />);
  write('500');
  save();
  expect(mockSetStock).toHaveBeenCalledWith(1, { amount: 500, unit: 'ml', since: undefined });
});

it('adds something once after a quick second tap', async () => {
  let answer!: (entry: { id: number }) => void;
  mockAdd.mockReturnValue(new Promise((done) => (answer = done)));
  open(<AddStockSheet />);
  const tap = () => find('ProductSearch').onPick({ key: 'Mleko' });
  await act(async () => {
    tap();
    tap();
  });
  await act(async () => tap());
  expect(mockAdd).toHaveBeenCalledTimes(1);
  await act(async () => answer({ id: 7 }));
  expect(find('ProductSearch').picked).toEqual(['Mleko']);
});
