/// <reference types="jest" />
import { stemEnglish, stemKey, stemPolish } from './word-stem';

it.each([
  ['miodu', 'Miód'], ['mąki pszennej', 'Mąka pszenna'], ['żółtego sera', 'Ser żółty'], ['cebuli', 'Cebula'],
  ['jajek', 'Jajka'], ['soli', 'Sól'], ['ziemniaków', 'Ziemniaki'], ['czosnku', 'Czosnek'],
])('knows that %s is %s', (written, name) => {
  expect(stemKey(written, stemPolish)).toBe(stemKey(name, stemPolish));
});

it('does the same in English', () => {
  expect(stemKey('red onions', stemEnglish)).toBe(stemKey('Red onion', stemEnglish));
  expect(stemKey('berries', stemEnglish)).toBe('berry');
});

it('does not mix poppy seeds with flour', () => {
  expect(stemKey('mak', stemPolish)).not.toBe(stemKey('mąka', stemPolish));
});
