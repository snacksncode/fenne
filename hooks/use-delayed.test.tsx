/// <reference types="jest" />
import { createElement } from 'react';
import { act, create, type ReactTestRenderer } from 'react-test-renderer';
import { useDelayed } from '@/hooks/use-delayed';

let app: ReactTestRenderer;
const Probe = ({ isOn }: { isOn: boolean }) => {
  return createElement('Probe', { isShown: useDelayed(isOn) });
};
const isShown = () => app.root.findByType('Probe' as never).props.isShown;
const pass = (ms: number) => act(() => { jest.advanceTimersByTime(ms); });
const turn = (isOn: boolean) => act(() => { app.update(<Probe isOn={isOn} />); });

beforeEach(() => {
  jest.useFakeTimers();
  act(() => { app = create(<Probe isOn />); });
});
afterEach(() => {
  act(() => app.unmount());
  jest.useRealTimers();
});

it('shows nothing when the wait is short', () => {
  pass(499);
  expect(isShown()).toBe(false);
  turn(false);
  pass(1000);
  expect(isShown()).toBe(false);
});

it('stays for at least 200 ms once it is shown', () => {
  pass(500);
  expect(isShown()).toBe(true);
  pass(50);
  turn(false);
  pass(149);
  expect(isShown()).toBe(true);
  pass(1);
  expect(isShown()).toBe(false);
});
