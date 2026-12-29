/// <reference types="jest" />
import { sidesOf } from './conversion-sides';

it('reads what one piece weighs, also from an older correction', () => {
  const egg = sidesOf({ ile: 50, miara: 'g', na: 1, baza: 'szt.' });
  expect(egg).toMatchObject({ of: { count: 1, unit: 'szt.' }, amount: { count: 50, unit: 'g' } });
  expect(egg.correct(60)).toEqual({ ile: 60, miara: 'g', na: 1, baza: 'szt.' });
  expect(sidesOf({ ile: 50, miara: 'g', na: 0.8, baza: 'szt.' }).amount).toEqual({ count: 63, unit: 'g' });
});

it('leaves a kitchen measure as it is', () => {
  const spoon = sidesOf({ ile: 1, miara: 'łyżka', na: 15, baza: 'g' });
  expect(spoon).toMatchObject({ of: { count: 1, unit: 'łyżka' }, amount: { count: 15, unit: 'g' } });
  expect(spoon.correct(20)).toEqual({ ile: 1, miara: 'łyżka', na: 20, baza: 'g' });
});
