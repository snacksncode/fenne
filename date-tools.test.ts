/// <reference types="jest" />
import type { TFunction } from 'i18next';
import { formatCountdown, formatDayTitle, getMonthDays, shiftMonth } from './date-tools';

describe('months in the calendar', () => {
  it('gives whole weeks from Monday, without the days of other months', () => {
    const days = getMonthDays('2026-12-15');
    expect(days).toHaveLength(35);
    expect(days.slice(0, 3)).toEqual([null, '2026-12-01', '2026-12-02']);
    expect(days.slice(-4)).toEqual(['2026-12-31', null, null, null]);
  });

  it('goes to the first day of another month', () => {
    expect(shiftMonth('2026-12-31', 1)).toBe('2027-01-01');
    expect(shiftMonth('2026-03-31', -1)).toBe('2026-02-01');
  });
});

it('names days in the Menu as simply as it can', () => {
  const t = ((key: string) => key) as TFunction;
  const title = (day: string, language = 'pl') => formatDayTitle(day, '2026-12-22', language, t);
  expect(['2026-12-21', '2026-12-22', '2026-12-23'].map((day) => title(day))).toEqual(['Yesterday', 'Today', 'Tomorrow']);
  expect(title('2026-12-24')).toBe('Czwartek 24');
  expect(title('2027-01-01')).toBe('Piątek 1 stycznia');
  expect(title('2027-01-01', 'en')).toBe('Friday, January 1');
});

it('writes the time that is left', () => {
  expect([0, 9, 65, 600, 3600, 5405].map(formatCountdown)).toEqual(['0:00', '0:09', '1:05', '10:00', '1:00:00', '1:30:05']);
});
