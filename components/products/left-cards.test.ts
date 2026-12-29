/// <reference types="jest" />
import { forgetProduct, leaveCard, type Screens, takeLeftCard } from './left-cards';

const stack = (...keys: string[]): Screens => ({ type: 'stack', index: keys.length - 1, routes: keys.map((key) => ({ key })) });
const leave = (state: Screens, productId: number) => {
  takeLeftCard(state);
  leaveCard({ from: 'home', productId }, productId);
};

afterEach(() => void takeLeftCard(stack('elsewhere')));

it('comes back only with its own screen, one after another', () => {
  leave(stack('tabs'), 1);
  leave(stack('tabs', 'recipe'), 2);
  expect(takeLeftCard(stack('tabs', 'recipe', 'settings'))).toBeUndefined();
  expect(takeLeftCard(stack('tabs', 'recipe'))).toMatchObject({ productId: 2 });
  expect(takeLeftCard(stack('tabs'))).toMatchObject({ productId: 1 });
  expect(takeLeftCard(stack('tabs'))).toBeUndefined();
});

it('is forgotten when nothing leads back to it', () => {
  leave(stack('tabs', 'recipe'), 2);
  takeLeftCard(stack('tabs'));
  expect(takeLeftCard(stack('tabs', 'recipe'))).toBeUndefined();
});

it('does not outlive its product, and follows a merged one', () => {
  leave(stack('tabs'), 1);
  forgetProduct(1, 5);
  expect(takeLeftCard(stack('tabs'))).toMatchObject({ productId: 5 });
  leave(stack('tabs'), 1);
  forgetProduct(1);
  expect(takeLeftCard(stack('tabs'))).toBeUndefined();
});
