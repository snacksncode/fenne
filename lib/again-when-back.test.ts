/// <reference types="jest" />
import { AppState, type AppStateStatus } from 'react-native';
import { againWhenBack } from './again-when-back';
import { ApiError } from './errors';

const listeners = new Set<(state: AppStateStatus) => void>();
const turn = (state: AppStateStatus) => {
  AppState.currentState = state;
  [...listeners].forEach((listener) => listener(state));
};
const lost = new TypeError('Network request failed');

beforeEach(() => {
  AppState.currentState = 'active';
  jest.spyOn(AppState, 'addEventListener').mockImplementation((_, listener) => {
    listeners.add(listener);
    return { remove: () => listeners.delete(listener) } as never;
  });
});
afterEach(() => expect(listeners.size).toBe(0));

it('asks once more when somebody is back', async () => {
  const ask = jest.fn().mockImplementationOnce(async () => { turn('background'); throw lost; }).mockResolvedValue('Leczo');
  const answer = againWhenBack(ask);
  await new Promise((done) => setTimeout(done));
  expect(ask).toHaveBeenCalledTimes(1);
  turn('active');
  expect(await answer).toBe('Leczo');
});

it('gives up when nobody was away, or when the server has refused', async () => {
  const ask = jest.fn().mockRejectedValue(lost);
  await expect(againWhenBack(ask)).rejects.toBe(lost);
  const refused = new ApiError(422, {});
  ask.mockImplementation(async () => { turn('background'); throw refused; });
  await expect(againWhenBack(ask)).rejects.toBe(refused);
  expect(ask).toHaveBeenCalledTimes(2);
});
