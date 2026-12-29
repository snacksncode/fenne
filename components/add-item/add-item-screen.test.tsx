/// <reference types="jest" />
import type { ReactNode } from 'react';
import { act, create, type ReactTestRenderer } from 'react-test-renderer';
import type { Added } from '@/components/add-item/adding';
import { AddItemScreen } from '@/components/add-item/add-item-screen';
import type { Where } from '@/components/add-item/amounts';

const mockMilk = { id: 1, name: 'Mleko', names: ['Mleko'], aisle: 'nabial-i-jajka', unit: 'ml', pack_size: 1000, last_bought_at: '2026-12-01' };
const mockPeas = { id: 2, name: 'Groszek', names: ['Groszek'], aisle: 'mrozonki', unit: 'g', pack_size: 450, last_bought_at: '2026-12-02' };
const mockSole = { id: 3, name: 'Mleko sojowe', names: ['Mleko sojowe'], aisle: 'napoje', unit: 'ml', pack_size: null, last_bought_at: null };
let mockProducts: { data?: object[]; error?: Error } = {};
const mockShowMessage = jest.fn();
let mockIsFieldFocused = true;
const mockFocus = jest.fn();

jest.mock('react-i18next', () => ({ useTranslation: () => ({ t: (key: string, values?: { defaultValue?: string }) => values?.defaultValue ?? key, i18n: { language: 'pl' } }) }));
jest.mock('expo-router', () => ({ useNavigation: () => ({ addListener: () => () => {} }) }));
jest.mock('react-native-safe-area-context', () => ({ useSafeAreaInsets: () => ({ top: 0, bottom: 0 }) }));
jest.mock('react-native-keyboard-controller', () => ({ KeyboardStickyView: 'KeyboardStickyView', useReanimatedKeyboardAnimation: () => ({}) }));
jest.mock('@/data/products', () => ({
  useProducts: () => mockProducts,
  useProductIndex: () => jest.requireActual('@/utils/product-search').createProductSearch({ products: mockProducts.data ?? [], catalog: undefined, language: 'pl' }),
}));
jest.mock('@/lib/message', () => ({ showMessage: (message: object) => mockShowMessage(message) }));
jest.mock('@/lib/navigation', () => ({ go: {} }));
jest.mock('@/components/add-item/adding-card', () => ({ AddingCard: 'AddingCard' }));
jest.mock('@/components/add-item/already', () => ({ useAlready: () => () => [] }));
jest.mock('@/components/add-item/option-row', () => ({ OptionRow: 'OptionRow' }));
jest.mock('@/components/native/states', () => ({ Pending: 'Pending' }));
jest.mock('@/components/products/amount-limits', () => ({ mostOf: () => 100 }));
jest.mock('@/components/ui/bars', () => {
  const { useImperativeHandle } = jest.requireActual('react');
  return {
    CloseButton: 'CloseButton',
    useTabsBottom: () => 0,
    GlassField: ({ ref, children }: any) => {
      useImperativeHandle(ref, () => ({ isFocused: () => mockIsFieldFocused, focus: mockFocus }));
      return children ?? null;
    },
  };
});
jest.mock('@/components/ui/page', () => {
  const scroll = { scrolled: { get: () => 0, set: () => {} } };
  return { usePageScroll: () => scroll };
});
jest.mock('@/components/ui/veil', () => ({ TopBand: 'TopBand' }));

const put = jest.fn();
const takeBack = jest.fn();
let app: ReactTestRenderer;
const open = (where: Where, { added = [], start = '', isUseless, question }: { added?: Added[]; start?: string; isUseless?: () => boolean; question?: ReactNode } = {}) =>
  act(() => { app = create(<AddItemScreen where={where} start={start} adding={{ added, put, takeBack }} isUseless={isUseless} question={question} />); });
const field = () => app.root.find(({ props }) => 'placeholder' in props).props;
const card = () => app.root.findAllByType('AddingCard' as never)[0]?.props;
const rows = () => app.root.findAllByType('OptionRow' as never).map(({ props }) => props);
const write = (text: string) => act(() => field().onChange(text));
const submit = () => act(() => field().onSubmit());

beforeEach(() => {
  jest.useFakeTimers();
  jest.clearAllMocks();
  put.mockReturnValue(true);
  mockIsFieldFocused = true;
  mockProducts = { data: [mockMilk, mockPeas, mockSole] };
});
afterEach(() => {
  act(() => app.unmount());
  jest.useRealTimers();
});

it('suggests what was bought recently, without what is of no use', () => {
  open('list');
  expect(rows().map(({ option }) => option.name)).toEqual(['Groszek', 'Mleko']);
  expect(card()).toBeUndefined();
  act(() => rows()[1]!.onPlus());
  expect(put).toHaveBeenCalledWith(expect.objectContaining({ id: 1 }), expect.objectContaining({ isWritten: false }), expect.any(Function));
  act(() => app.unmount());
  open('list', { isUseless: () => true });
  expect(rows()).toEqual([]);
});

it('shows the best one in the card and the others above it', () => {
  open('list');
  write('mlek 2');
  expect(card()).toMatchObject({ option: { name: 'Mleko' }, amount: { count: 2, pack: { count: 1, unit: 'l' } }, isDone: false });
  expect(rows().map(({ option, isNew }) => [option.name, isNew])).toEqual([['mlek', true], ['Mleko sojowe', false]]);
  submit();
  const [option, wanted] = put.mock.calls[0]!;
  expect(option.name).toBe('Mleko');
  expect(wanted).toMatchObject({ isWritten: true, isFrozen: false });
  expect(wanted.amountFor(option)).toMatchObject({ count: 2, unit: 'op.' });
  // Said for a moment, while the field already waits for the next thing.
  expect(field().value).toBe('');
  expect(card()).toMatchObject({ option: { name: 'Mleko' }, isDone: true });
  act(() => { jest.advanceTimersByTime(800); });
  expect(card()).toBeUndefined();
});

it('writes in the field what the stepper has chosen, and reads it back', () => {
  open('list');
  write('mleko');
  act(() => card().onAmount({ ...card().amount, count: 3 }));
  expect(field().value).toBe('mleko 3');
  expect(card().amount).toMatchObject({ count: 3, pack: { count: 1, unit: 'l' } });
  write('mleko 4');
  expect(card().amount.count).toBe(4);
  act(() => card().onAmount({ ...card().amount, count: 0 }));
  submit();
  expect(put).not.toHaveBeenCalled();
});

it('puts a touched row in the card and keeps the others', () => {
  open('list');
  write('mlek 2 l');
  act(() => rows()[1]!.onPick());
  expect(field().value).toBe('Mleko sojowe 2 l');
  expect(card()).toMatchObject({ option: { name: 'Mleko sojowe' }, amount: { count: 2, unit: 'l' } });
  expect(rows().map(({ option }) => option.name)).toEqual(['mlek', 'Mleko']);
});

it('gives back what was written when it was not added', () => {
  open('home');
  write('mleko 2');
  submit();
  expect(field().value).toBe('');
  act(() => put.mock.calls[0]![2]());
  expect(field().value).toBe('mleko 2');
});

it('knows what lives in the freezer, and that somebody has said otherwise', () => {
  open('home');
  write('groszek');
  expect(card().isFrozen).toBe(true);
  act(() => card().onPlace(false));
  submit();
  expect(put.mock.calls[0]![1]).toMatchObject({ isFrozen: false });
});

it('does not add more than anybody has and keeps what was written', () => {
  open('home');
  write('mleko sojowe 999999 g');
  submit();
  expect(put).not.toHaveBeenCalled();
  expect(mockShowMessage).toHaveBeenCalledWith({ text: 'home:at_most' });
  expect(field().value).toBe('mleko sojowe 999999 g');
});

it('takes back what was added, also when it is not a recent thing', () => {
  const oat = { ...mockSole, id: 9, name: 'Mleko owsiane' } as unknown as Added['option'];
  open('list', { added: [{ option: oat, amount: { count: 1, unit: 'op.' }, isFrozen: false, wasThere: false }] });
  expect(rows().map(({ option }) => option.name)).toEqual(['Mleko owsiane', 'Groszek', 'Mleko']);
  act(() => rows()[0]!.onPlus());
  expect(takeBack).toHaveBeenCalledWith(oat);
  expect(put).not.toHaveBeenCalled();
});

it('waits for the products instead of calling everything new, but the List can do without them', () => {
  mockProducts = {};
  open('home', { start: 'mleko' });
  expect(app.root.findAllByType('Pending' as never)).toHaveLength(1);
  submit();
  expect(put).not.toHaveBeenCalled();
  act(() => app.unmount());
  mockProducts = { error: new Error() };
  open('list', { start: 'mleko' });
  submit();
  expect(put).toHaveBeenCalledWith(expect.objectContaining({ id: null, name: 'mleko' }), expect.anything(), expect.anything());
});

it('asks for the aisle of something quite new, until another name is written', () => {
  open('list');
  write('teddy');
  expect(card()).toMatchObject({ isNew: true, option: { aisle: 'inne' } });
  act(() => card().onAisle('chemia'));
  write('teddy 2');
  expect(card().option.aisle).toBe('chemia');
  submit();
  expect(put).toHaveBeenCalledWith(expect.objectContaining({ id: null, name: 'teddy', aisle: 'chemia' }), expect.anything(), expect.anything());
  write('teddyx');
  expect(card().option.aisle).toBe('inne');
  write('mleko');
  expect(card().isNew).toBe(false);
});

it('adds at once, also from the number, and goes back to the name', () => {
  mockIsFieldFocused = false;
  open('list');
  write('mleko');
  act(() => card().onAdd());
  expect(put).toHaveBeenCalledTimes(1);
  expect(mockFocus).toHaveBeenCalledTimes(1);
});
