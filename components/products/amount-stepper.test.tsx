/// <reference types="jest" />
import { useState } from 'react';
import { act, create, type ReactTestRenderer } from 'react-test-renderer';
import { AmountStepper } from '@/components/products/amount-stepper';
import type { Amount } from '@/lib/amount';

jest.mock('react-i18next', () => ({ useTranslation: () => ({ t: (key: string) => key, i18n: { language: 'pl' } }) }));
jest.mock('@/hooks/use-styles', () => ({ useColors: () => ({}) }));
jest.mock('@/lib/haptics', () => ({ haptics: { select: () => {} } }));
jest.mock('@/components/native/text', () => ({ Text: 'Text' }));
jest.mock('@/components/native/glass', () => ({ Glass: 'View' }));
jest.mock('@/components/native/touch', () => ({ Touch: 'Touch' }));

let app: ReactTestRenderer;
function Screen({ isDraft }: { isDraft?: boolean }) {
  const [amount, setAmount] = useState<Amount>({ count: 300, unit: 'g' });
  return <AmountStepper label="Mąka" amount={amount} onChange={setAmount} isDraft={isDraft} />;
}
const saved = () => app.root.findByType(AmountStepper).props.amount.count;
const field = () => app.root.findAll(({ props }) => !!props.onChangeText)[0]!.props;
const write = (text: string) => {
  act(() => app.root.findAll(({ props }) => props.accessibilityRole === 'adjustable')[0]!.props.onPress());
  act(() => field().onChangeText(text));
};
const press = (by: 'minus' | 'plus') => act(() => app.root.findAllByType('Touch' as never)[by === 'minus' ? 0 : 1]!.props.onPress());

beforeEach(() => act(() => { app = create(<Screen />); }));
afterEach(() => act(() => app.unmount()));

it('counts from the number that is being written, and shows what it has saved', () => {
  write('500');
  press('plus');
  expect([field().value, saved()]).toEqual(['550', 550]);
  press('plus');
  press('minus');
  press('minus');
  expect([field().value, saved()]).toEqual(['500', 500]);
  // The keyboard is still there, so the next digits count too.
  act(() => field().onChangeText('5001'));
  expect([field().value, saved()]).toEqual(['5001', 5001]);
});

it('counts from a zero that is not saved yet', () => {
  write('0');
  expect(saved()).toBe(300);
  press('plus');
  expect([field().value, saved()]).toEqual(['10', 10]);
});

it('keeps an unfinished number as it was written', () => {
  write('0,');
  expect([field().value, saved()]).toEqual(['0.', 300]);
  act(() => field().onChangeText('0,5'));
  expect([field().value, saved()]).toEqual(['0.5', 0.5]);
});

it('saves a zero when the number is left', () => {
  write('0');
  act(() => field().onBlur());
  expect(saved()).toBe(0);
});

it('counts a zero at once when nothing is saved before the main button', () => {
  act(() => app.update(<Screen isDraft />));
  write('0');
  expect([field().value, saved()]).toEqual(['0', 0]);
  act(() => field().onChangeText('0,5'));
  expect([field().value, saved()]).toEqual(['0.5', 0.5]);
});
