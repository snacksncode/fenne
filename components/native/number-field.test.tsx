/// <reference types="jest" />
import { act, create, type ReactTestRenderer } from 'react-test-renderer';
import type { SharedValue } from 'react-native-reanimated';
import { NumberField } from '@/components/native/number-field';

const update = jest.fn();
let app: ReactTestRenderer;
const onChangeText = jest.fn();
const drawn = { set: jest.fn() } as unknown as SharedValue<string>;
const open = (value: string) => <NumberField value={value} drawn={drawn} onChangeText={onChangeText} />;
const native = () => app.root.findByType('TransformerTextInput' as never).props;

beforeEach(() => {
  jest.clearAllMocks();
  act(() => { app = create(open('2'), { createNodeMock: () => ({ update }) }); });
});
afterEach(() => act(() => app.unmount()));

it.each([['2,5', '2.5'], ['2.5', '2.5'], ['2,', '2.'], [',5', '.5'], ['1,2,3', '1.23'], ['25', '25'], ['', '']])('draws %s as %s', (written, shown) => {
  expect(native().transformer.worklet({ value: written })).toEqual({ value: shown });
  expect(drawn.set).toHaveBeenCalledWith(shown);
});

it('leaves what is written alone, and changes it only for a new number from outside', () => {
  act(() => native().onChangeText('2.'));
  act(() => app.update(open('2.')));
  expect(onChangeText.mock.calls).toEqual([['2.']]);
  expect(update).not.toHaveBeenCalled();
  act(() => app.update(open('3')));
  expect(update.mock.calls).toEqual([[{ value: '3' }]]);
  // The field tells about it too, but nobody has written it.
  act(() => native().onChangeText('3'));
  expect(onChangeText).toHaveBeenCalledTimes(1);
});
