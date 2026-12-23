/// <reference types="jest" />
import { createElement } from 'react';
import { act, create, type ReactTestRenderer } from 'react-test-renderer';
import { useOnce } from '@/components/native/use-once';

let app: ReactTestRenderer;
const Probe = ({ onPress }: { onPress: () => unknown }) => {
  return createElement('Button', { onPress: useOnce(onPress) });
};
const open = (onPress: () => unknown) => act(() => { app = create(<Probe onPress={onPress} />); });
const press = () => app.root.findByType('Button' as never).props.onPress();
const pass = (ms: number) => act(() => jest.advanceTimersByTimeAsync(ms));

beforeEach(() => jest.useFakeTimers());
afterEach(() => {
  act(() => app.unmount());
  jest.useRealTimers();
});

it('takes a double touch as one, and a later one again', async () => {
  const onPress = jest.fn();
  open(onPress);
  press();
  press();
  await pass(400);
  press();
  expect(onPress).toHaveBeenCalledTimes(1);
  await pass(200);
  press();
  expect(onPress).toHaveBeenCalledTimes(2);
});

it('waits for the end of what it started, also of a failure', async () => {
  let fail!: (error: Error) => void;
  const onPress = jest.fn(() => new Promise((_, reject) => (fail = reject)));
  open(onPress);
  press();
  await pass(5000);
  press();
  expect(onPress).toHaveBeenCalledTimes(1);
  fail(new Error());
  await pass(0);
  press();
  expect(onPress).toHaveBeenCalledTimes(2);
});
