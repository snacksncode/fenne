/// <reference types="jest" />
import { changeLanguage, t } from 'i18next';
import { formatDay, formatMonth, formatRelativeDay } from '@/date-tools';
import { ApiError } from '@/lib/errors';
import { errorMessage, errorMessages } from './error-messages';
import en from './en';
import pl from './pl';
import '.';

const speak = (language: 'pl' | 'en') => changeLanguage(language);

it.each([
  [1, '1 dzień'], [2, '2 dni'], [4, '4 dni'], [5, '5 dni'], [12, '12 dni'], [22, '22 dni'],
])('counts days in Polish: %s', async (count, text) => {
  await speak('pl');
  expect(t('days', { count })).toBe(text);
});

it('counts days in English', async () => {
  await speak('en');
  expect([1, 2].map((count) => t('days', { count }))).toEqual(['1 day', '2 days']);
});

it('names days in both languages', () => {
  expect([formatDay('2026-12-04', 'pl'), formatMonth('2026-12-04', 'pl')]).toEqual(['piątek, 4 grudnia', 'grudzień 2026']);
  expect([formatDay('2026-12-04', 'en'), formatMonth('2026-12-04', 'en')]).toEqual(['Friday, December 4', 'December 2026']);
});

it.each([
  ['2026-12-04', 'dziś'], ['2026-12-05', 'jutro'], ['2026-12-03', 'wczoraj'], ['2026-12-08', 'za 4 dni'],
  ['2026-11-27', '7 dni temu'], ['2026-11-13', '3 tygodnie temu'], ['2026-10-01', '2 miesiące temu'],
  ['2026-07-04', '5 miesięcy temu'],
])('says how far %s is', async (day, text) => {
  await speak('pl');
  expect(formatRelativeDay(day, '2026-12-04', t)).toBe(text);
});

it('explains refusals and a lost connection', async () => {
  await speak('pl');
  expect(errorMessage(new TypeError('Network request failed'), t)).toBe(pl.errors.offline);
  expect(errorMessage(new ApiError(500, {}), t)).toBe(pl.errors.server);
  expect(errorMessage(new ApiError(422, { base: ['last_person'] }), t)).toBe(pl.errors.last_person);
  expect(errorMessage(new ApiError(422, { name: ['a_new_code'] }), t)).toBe(pl.errors.invalid);
  expect(errorMessages(new ApiError(422, { email: ['taken'], 'ingredients.0.quantity': ['invalid'] }), t)).toEqual({
    email: pl.errors.fields.email.taken,
    'ingredients.0.quantity': pl.errors.invalid,
  });
});

it('has the same texts in both languages', () => {
  const names = (texts: object, path = ''): string[] =>
    Object.entries(texts).flatMap(([name, text]) =>
      typeof text === 'string' ? `${path}${name.replace(/_(one|few|many|other)$/, '')}` : names(text, `${path}${name}.`)
    );
  expect(new Set(names(en))).toEqual(new Set(names(pl)));
});
