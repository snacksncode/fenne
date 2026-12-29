/// <reference types="jest" />
import { forEyes } from './for-eyes';

it.each([
  [1.7, 'szt.', 1.5],
  [2.251, 'szt.', 2.25],
  [0.2, 'szt.', 0.5],
  [433.4, 'g', 433],
  [2.5, 'g', 2.5],
] as const)('shows %s %s as %s', (amount, unit, shown) => {
  expect(forEyes(amount, unit)).toBe(shown);
});
