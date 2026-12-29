/// <reference types="jest" />
import { dayOfMonth, firstDayOf, formatCountdown, formatShortDayRange, fromDayNumber, getMonday, getWeekday, monthOfDay, shiftMonth, toDayNumber, weekOfDay, weeksOfMonth } from './date-tools';

it('knows the number of a day in its month', () => {
  expect(['2026-12-05', '2026-12-31'].map(dayOfMonth)).toEqual([5, 31]);
});

describe('months in the calendar', () => {
  it('goes to the first day of another month', () => {
    expect(shiftMonth('2026-12-31', 1)).toBe('2027-01-01');
    expect(shiftMonth('2026-03-31', -1)).toBe('2026-02-01');
  });
});

it('writes the time that is left', () => {
  expect([0, 9, 65, 600, 3600, 5405].map(formatCountdown)).toEqual(['0:00', '0:09', '1:05', '10:00', '1:00:00', '1:30:05']);
});

describe('days as numbers', () => {
  it.each(['2023-12-31', '2024-01-01', '2026-03-29', '2026-12-25', '2028-02-29'])('goes there and back: %s', (day) => {
    const number = toDayNumber(day);
    expect(fromDayNumber(number)).toBe(day);
    expect(number - weekOfDay(number) * 7).toBe(getWeekday(day));
    expect(fromDayNumber(firstDayOf(monthOfDay(number)))).toBe(`${day.slice(0, 8)}01`);
  });

  it('counts the weeks that a month has a part of', () => {
    const weeks = (day: string) => weeksOfMonth(monthOfDay(toDayNumber(day)));
    expect(['2026-02-10', '2026-12-10', '2026-08-10'].map(weeks)).toEqual([5, 5, 6]);
    expect(weeks('2027-02-10')).toBe(4);
  });
});

it('writes the days of a shopping shortly', () => {
  expect(formatShortDayRange('2026-12-23', '2026-12-29', 'pl')).toBe('23–29 gru');
  expect(formatShortDayRange('2026-12-23', '2027-01-03', 'pl')).toBe('23 gru–3 sty');
  expect(formatShortDayRange('2026-12-23', '2026-12-23', 'pl')).toBe('23 gru');
  expect(formatShortDayRange('2026-12-23', '2026-12-29', 'en')).toBe('Dec 23–29');
});

it('finds the Monday of a week, also in the previous month', () => {
  expect(getMonday('2026-12-06')).toBe('2026-11-30');
  expect(getMonday('2026-12-07')).toBe('2026-12-07');
});
