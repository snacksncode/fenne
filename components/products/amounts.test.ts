/// <reference types="jest" />
import { changeLanguage, t } from 'i18next';
import '@/i18n';
import { createAmounts } from './amounts';

const inLanguage = async (language: 'pl' | 'en') => {
  await changeLanguage(language);
  return createAmounts(t, language);
};
const plain = (text: string) => text.replaceAll(' ', ' ');

it('rounds up what is counted in grams', async () => {
  const { formatWhole } = await inLanguage('pl');
  expect([400, 382.4, 1240].map((amount) => plain(formatWhole(amount, 'g')))).toEqual(['400 g', '383 g', '1.24 kg']);
});

it.each([
  [0.1, 'mniej niż pół sztuki'], [0.6, 'pół sztuki'], [0.9, '1 sztuka'], [1.2, '2 sztuki'], [1.7, '2 sztuki'],
  [1.5, 'półtorej sztuki'], [2, '2 sztuki'], [4.6, '5 sztuk'],
])('says %s of a counted piece without a fraction', async (amount, text) => {
  expect((await inLanguage('pl')).formatWhole(amount, 'szt.')).toBe(text);
});

it('formats measures of recipes in both languages', async () => {
  const pl = await inLanguage('pl');
  expect([pl.format(1500, 'g'), pl.format(1, 'łyżka'), pl.format(1.5, 'łyżka'), pl.format(5, 'pęczek')].map(plain)).toEqual([
    '1.5 kg', '1 łyżka', '1.5 łyżki', '5 pęczków',
  ]);
  expect([pl.format(null, 'do smaku'), pl.format(null, null), pl.format(2, null)]).toEqual(['do smaku', '', '2']);
  const en = await inLanguage('en');
  expect([en.format(1.5, 'szt.'), en.format(2, 'garść')]).toEqual(['one and a half pieces', '2 handfuls']);
});

it('says halves of pieces and bunches in words and the rest in numbers', async () => {
  const pl = await inLanguage('pl');
  expect([0.5, 1.5, 2.5].map((amount) => pl.format(amount, 'szt.'))).toEqual(['pół sztuki', 'półtorej sztuki', '2.5 sztuki']);
  expect([0.5, 1.5, 2.5].map((amount) => pl.format(amount, 'pęczek'))).toEqual(['pół pęczka', 'półtora pęczka', '2.5 pęczka']);
  expect([pl.format(0.5, 'łyżka'), pl.format(0.5, null), pl.measure(0.5, 'pęczek')]).toEqual(['0.5 łyżki', '0.5', 'pęczka']);
  const en = await inLanguage('en');
  expect([en.format(0.5, 'pęczek'), en.format(1.5, 'pęczek'), en.measure(0.5, 'pęczek')]).toEqual([
    'half a bunch', 'one and a half bunches', 'bunches',
  ]);
});

it('calls a glass a cup in English', async () => {
  const pl = await inLanguage('pl');
  expect([1, 2, 5, 0.25].map((amount) => pl.format(amount, 'szklanka'))).toEqual(['1 szklanka', '2 szklanki', '5 szklanek', '0.25 szklanki']);
  expect((await inLanguage('en')).format(2, 'szklanka')).toBe('2 cups');
});

it('says how long something stays', async () => {
  const { shelfTime } = await inLanguage('pl');
  expect([null, 0, 1, 10, 14, 30, 60].map(shelfTime)).toEqual([
    'Aż się zużyje', 'Aż się zużyje', '1 dzień', '10 dni', '2 tygodnie', '1 miesiąc', '2 miesiące',
  ]);
});
