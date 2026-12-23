/// <reference types="jest" />
import { useState } from 'react';
import { TextInput } from 'react-native';
import { act, create, type ReactTestRenderer } from 'react-test-renderer';
import { AmountDial } from './amount-dial';

const mockChange = jest.fn();
jest.mock('react-i18next', () => ({ useTranslation: () => ({ t: (key: string) => key, i18n: { language: 'pl' } }) }));
jest.mock('@/components/native/system-icon', () => ({ SystemIcon: 'SystemIcon' }));
jest.mock('@/components/native/text', () => ({ Text: 'Text' }));
jest.mock('@/components/native/touch', () => ({ Touch: 'Touch' }));
jest.mock('@/data/products', () => ({}));
jest.mock('@/hooks/use-styles', () => ({ createStyles: () => () => ({}), useColors: () => ({}) }));
jest.mock('@/lib/sheet-context', () => ({
  SheetPresentedContext: jest.requireActual('react').createContext(true),
}));
jest.mock('@/lib/haptics', () => ({ haptics: { select: () => {} } }));

let screen: ReactTestRenderer;
const field = () => screen.root.findByType(TextInput).props;
/** What is seen, also when it only waits to be written over. */
const seen = () => field().value || field().placeholder;
const touch = () => act(async () => field().onFocus());
const type = (text: string) => act(async () => field().onChangeText(text));
const leave = () =>
  act(async () => {
    field().onEndEditing();
    field().onBlur();
  });
const press = (label: string) =>
  act(async () => screen.root.findAllByType('Touch' as never).find(({ props }) => props.accessibilityLabel === label)!.props.onPress());

/** A sheet that saves with its check. */
function Pack({ size }: { size: number | null }) {
  const [value, setValue] = useState(size);
  const change = (next: number | null) => {
    mockChange(next);
    setValue(next);
  };
  return <AmountDial label="Opakowanie" unit="g" step={50} value={value} onChange={change} onType={change} />;
}
const open = (size: number | null) => act(async () => void (screen = create(<Pack size={size} />)));

beforeEach(() => jest.clearAllMocks());
afterEach(() => act(() => screen.unmount()));

it('writes a new number in the place of the old one', async () => {
  await open(250);
  await touch();
  expect(field()).toMatchObject({ value: '', placeholder: '250' });
  await type('4');
  expect(seen()).toBe('4');
  await type('40');
  expect(mockChange).toHaveBeenLastCalledWith(40);
  await leave();
  expect(field().value).toBe('40');
});

it('keeps the old number when nothing was written', async () => {
  await open(250);
  await touch();
  await leave();
  expect(field().value).toBe('250');
  expect(mockChange).not.toHaveBeenCalled();
});

it('writes also over a number reached with the plus while the keyboard is open', async () => {
  await open(250);
  await touch();
  await type('4');
  await press('Opakowanie: more');
  expect(field()).toMatchObject({ value: '', placeholder: '50' });
  await type('7');
  expect(mockChange).toHaveBeenLastCalledWith(7);
});

it('keeps a wrong number to be corrected', async () => {
  await open(250);
  await touch();
  await type('1,,');
  await leave();
  expect(field().value).toBe('1,,');
  expect(mockChange).toHaveBeenLastCalledWith(NaN);
  await press('Opakowanie: more');
  expect(field().value).toBe('50');
});
