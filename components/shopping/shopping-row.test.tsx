/// <reference types="jest" />
import { act, create, type ReactTestRenderer } from 'react-test-renderer';
import type { ListItemDTO } from '@/data/list';
import type { ShoppingLine } from '@/data/shopping-lines';
import type { BuyQuantity } from '@/data/shopping-math';
import { ShoppingRow } from './shopping-row';

jest.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string, values?: { amount?: string; name?: string; defaultValue?: string }) =>
      values?.defaultValue ?? [key.replace('products:', ''), values?.amount ?? values?.name].filter((part) => part !== undefined).join(' '),
    i18n: { language: 'pl' },
  }),
}));
jest.mock('@/components/native/check', () => ({ Check: 'Check' }));
jest.mock('@/components/products/amount-limits', () => ({ mostOf: () => 1000 }));
jest.mock('@/components/ui/pill', () => ({ Pill: 'Pill' }));
jest.mock('@/components/products/amount-stepper', () => ({ AmountStepper: 'AmountStepper' }));

const line = (changes: Partial<ShoppingLine>): ShoppingLine => ({
  product: { id: 1, name: 'Mąka', aisle: 'do-pieczenia', unit: 'g', pack_size: null },
  needed: 700, meals: [], group: 'buy', isLate: false, isReminder: false, parts: [], missing: null, home: { fresh: 0, frozen: 0 }, atHome: 0,
  row: undefined, isNeeded: true, isChosen: true, isChanged: false,
  buy: { unit: 'g', packs: null, amount: null, pack_size: null, needed_amount: 700, loose: {} },
  ...changes,
});
const meal = (id: number, name: string, quantity: number) => ({ id, name, date: '2026-12-06', category: 'dinner' as const, recipe_id: id, needed: [{ quantity, unit: 'g' }] });

let app: ReactTestRenderer;
const onHome = jest.fn();
const onBuy = jest.fn<void, [ShoppingLine, BuyQuantity]>();
const show = (changes: Partial<ShoppingLine>) => {
  const row = <ShoppingRow line={line(changes)} isOpen onToggle={() => {}} onOpen={() => {}} onHome={onHome} onBuy={onBuy} />;
  act(() => { app = create(row); });
};
const label = () => app.root.find(({ props }) => props.accessibilityRole === 'checkbox').props.accessibilityLabel.replaceAll(' ', ' ');
const pill = () => app.root.findByType('Pill' as never).props.amount?.replaceAll(' ', ' ');
const steppers = () => app.root.findAllByType('AmountStepper' as never).map(({ props }) => props);

afterEach(() => act(() => app.unmount()));

it('says what is needed, what is at home and what is on the List', () => {
  show({ meals: [meal(1, 'Pizza', 500), meal(2, 'Placki', 300)], atHome: 100, row: { product: { pack_size: null }, unit: 'g', amount: 200, packs: null, loose: {} } as unknown as ListItemDTO });
  expect(pill()).toBe('700 g');
  expect(label()).toBe('Mąka, 700 g, needed 800 g, home_has 100 g, list_has 200 g, Pizza 500 g, Placki 300 g');
});

it('has what is at home on the pill when nothing is missing', () => {
  show({ meals: [meal(1, 'Pizza', 500)], atHome: 900, isNeeded: false, isChosen: false, buy: null });
  expect(pill()).toBe('900 g');
  expect(label()).toBe('Mąka, 900 g, Pizza 500 g');
  // Nobody knows how much there is.
  act(() => app.unmount());
  show({ atHome: null, isNeeded: false, isChosen: false, buy: null });
  expect(pill()).toBeUndefined();
});

it('keeps the unit while a number is being written', () => {
  show({ atHome: 1500 });
  expect(steppers()[0]!.amount).toEqual({ count: 1.5, unit: 'kg' });
  act(() => steppers()[0]!.onChange({ count: 0.5, unit: 'kg' }));
  expect(onHome).toHaveBeenLastCalledWith(line({ atHome: 1500 }), 500);
  act(() => app.update(<ShoppingRow line={line({ atHome: 500 })} isOpen onToggle={() => {}} onOpen={() => {}} onHome={onHome} onBuy={onBuy} />));
  expect(steppers()[0]!.amount).toEqual({ count: 0.5, unit: 'kg' });
  act(() => steppers()[1]!.onChange({ count: 750, unit: 'g' }, 1));
  expect(onBuy).toHaveBeenLastCalledWith(line({ atHome: 500 }), { amount: 750 });
});
