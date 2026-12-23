/// <reference types="jest" />
import { changeLanguage, t } from 'i18next';
import '@/i18n';
import { createAmounts, parseAmount } from './amounts';

const butter = { unit: 'g', pack_size: 200 } as const;
const flour = { unit: 'g', pack_size: null } as const;
const eggs = { unit: 'szt.', pack_size: 10 } as const;
const inLanguage = async (language: 'pl' | 'en') => {
  await changeLanguage(language);
  return createAmounts(t, language);
};
const plain = (text: string) => text.replaceAll(' ', ' ');

it.each([
  [30, 'końcówka paczki'], [50, 'ćwierć paczki'], [100, 'pół paczki'], [150, 'ponad pół paczki'], [180, 'prawie cała paczka'],
  [200, '1 paczka'], [240, 'ponad paczka'], [300, 'półtorej paczki'], [340, 'prawie 2 paczki'], [400, '2 paczki'],
  [440, 'ponad 2 paczki'], [500, '2 i pół paczki'], [1000, '5 paczek'],
])('says how many packs %s g is', async (amount, text) => {
  expect((await inLanguage('pl')).describe(amount, butter)).toBe(text);
});

it('gives numbers where packs are unknown or things are counted one by one', async () => {
  const { describe, estimate } = await inLanguage('pl');
  expect(plain(describe(340, flour))).toBe('ok. 340 g');
  expect(describe(4, eggs)).toBe('4 sztuki');
  expect([400, 382.4, 82.4].map((amount) => plain(estimate(amount, butter)))).toEqual(['400 g', 'ok. 380 g', 'ok. 82 g']);
});

it.each([
  [0.1, 'mniej niż pół sztuki'], [0.6, 'pół sztuki'], [0.9, 'ok. 1 sztuka'], [1.2, 'ok. 1 sztuka'], [1.7, 'ok. 2 sztuki'],
  [1.5, 'półtorej sztuki'], [2, '2 sztuki'], [4.6, 'ok. 5 sztuk'],
])('says %s of a counted piece without a fraction', async (amount, text) => {
  const { describe, formatWhole } = await inLanguage('pl');
  expect([describe(amount, eggs), formatWhole(amount, 'szt.')]).toEqual([text, text]);
});

it('formats measures of recipes in both languages', async () => {
  const pl = await inLanguage('pl');
  expect([pl.format(1500, 'g'), pl.format(1, 'łyżka'), pl.format(1.5, 'łyżka'), pl.format(5, 'pęczek')].map(plain)).toEqual([
    '1,5 kg', '1 łyżka', '1,5 łyżki', '5 pęczków',
  ]);
  expect([pl.format(null, 'do smaku'), pl.format(null, null), pl.format(2, null)]).toEqual(['do smaku', '', '2']);
  const en = await inLanguage('en');
  expect([en.format(1.5, 'szt.'), en.format(2, 'garść'), en.describe(300, butter)]).toEqual([
    'one and a half pieces', '2 handfuls', 'one and a half packs',
  ]);
});

it('says halves of pieces and bunches in words and the rest in numbers', async () => {
  const pl = await inLanguage('pl');
  expect([0.5, 1.5, 2.5].map((amount) => pl.format(amount, 'szt.'))).toEqual(['pół sztuki', 'półtorej sztuki', '2,5 sztuki']);
  expect([0.5, 1.5, 2.5].map((amount) => pl.format(amount, 'pęczek'))).toEqual(['pół pęczka', 'półtora pęczka', '2,5 pęczka']);
  expect([pl.format(0.5, 'łyżka'), pl.format(0.5, null), pl.measure(0.5, 'pęczek')]).toEqual(['0,5 łyżki', '0,5', 'pęczka']);
  const en = await inLanguage('en');
  expect([en.format(0.5, 'pęczek'), en.format(1.5, 'pęczek'), en.measure(0.5, 'pęczek')]).toEqual([
    'half a bunch', 'one and a half bunches', 'bunches',
  ]);
});

it('calls a glass a cup in English', async () => {
  const pl = await inLanguage('pl');
  expect([1, 2, 5, 0.25].map((amount) => pl.format(amount, 'szklanka'))).toEqual(['1 szklanka', '2 szklanki', '5 szklanek', '0,25 szklanki']);
  expect((await inLanguage('en')).format(2, 'szklanka')).toBe('2 cups');
});

it('says when something disappears', async () => {
  const { shelfTime } = await inLanguage('pl');
  expect([null, 0, 1, 10, 14, 30, 60].map(shelfTime)).toEqual([
    'gdy się zużyje', 'gdy się zużyje', 'po 1 dniu', 'po 10 dniach', 'po 2 tygodniach', 'po miesiącu', 'po 2 miesiącach',
  ]);
});

it('reads typed amounts', () => {
  expect(['1,5', '200', '0', '', 'dwa', '-1'].map(parseAmount)).toEqual([1.5, 200, 0, null, null, null]);
});
