import type { TFunction } from 'i18next';
import {
  differenceInCalendarDays,
  differenceInCalendarMonths,
  format,
  parse,
  addDays,
  addMonths,
  eachDayOfInterval,
  startOfISOWeek,
  startOfMonth,
  startOfDay,
  endOfMonth,
  endOfISOWeek,
  eachWeekOfInterval,
  formatISO,
  getISODay,
  parseISO,
} from 'date-fns';
import { enUS, pl } from 'date-fns/locale';
import { capitalize } from 'remeda';

const YEAR_WEEK = "RRRR-'W'II";

// 2025-05-24 -> Date
export { parseISO } from 'date-fns';

// Date -> 2025-05-24
export const formatDateToISO = (date: Date) => {
  return formatISO(date, { representation: 'date' });
};

export const formatFriendlyDate = (dateString: string) => {
  return format(parseISO(dateString), 'EEEE, MMMM do, yyyy');
};

export const getISOWeekString = (dateString: string) => {
  return format(parseISO(dateString), YEAR_WEEK);
};

export const getDatesFromISOWeek = (weekString: string) => {
  const startOfWeek = parse(weekString, YEAR_WEEK, new Date());
  return Array.from({ length: 7 }).map((_, index) => formatDateToISO(addDays(startOfWeek, index)));
};

export const getISOWeeksForMonth = (dateString: string) => {
  const date = parseISO(dateString);
  const start = startOfISOWeek(startOfMonth(date));
  const end = endOfISOWeek(endOfMonth(date));
  return eachWeekOfInterval({ start, end }, { weekStartsOn: 1 }).map((w) => format(w, YEAR_WEEK));
};

// Use local calendar midnight so daylight-saving days may be 23 or 25 hours.
export const millisecondsUntilNextDay = (now: Date) => {
  return startOfDay(addDays(now, 1)).getTime() - now.getTime();
};

// Calendar selections represent a date, not a local instant. Reject rollover dates.
export const calendarDateToTimestamp = (value: string): string | null => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  const date = new Date(`${value}T00:00:00.000Z`);
  return Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== value ? null : date.toISOString();
};

export type ScheduleDateRange = { start: string; end: string };

export const getScheduleDateRange = (today: string): ScheduleDateRange => ({
  start: formatDateToISO(addDays(startOfISOWeek(parseISO(today)), -7)),
  end: formatDateToISO(addDays(endOfISOWeek(parseISO(today)), 7)),
});

export const getWeeksInDateRange = (range: ScheduleDateRange) =>
  eachWeekOfInterval(range, { weekStartsOn: 1 }).map((week) => format(week, YEAR_WEEK));

export const expandScheduleDateRange = (range: ScheduleDateRange, direction: 'past' | 'future'): ScheduleDateRange =>
  direction === 'past'
    ? { ...range, start: formatDateToISO(addDays(parseISO(range.start), -7)) }
    : { ...range, end: formatDateToISO(addDays(parseISO(range.end), 7)) };

export const includeDateInScheduleRange = (range: ScheduleDateRange, date: string): ScheduleDateRange => {
  if (date >= range.start && date <= range.end) return range;
  const surrounding = getScheduleDateRange(date);
  return {
    start: range.start < surrounding.start ? range.start : surrounding.start,
    end: range.end > surrounding.end ? range.end : surrounding.end,
  };
};

/** The day of a moment on this phone, 2025-05-24. */
export const toDay = (timestamp: string) => formatDateToISO(parseISO(timestamp));

/** 0 for Monday, 6 for Sunday. */
export const getWeekday = (day: string) => getISODay(parseISO(day)) - 1;

/** How many days are left from `today` to `day`. */
export const daysUntil = (day: string, today: string) => differenceInCalendarDays(parseISO(day), parseISO(today));

/** Moves `day` by as many days as there are between `from` and `to`. */
export const shiftDay = (day: string, from: string, to: string) =>
  formatDateToISO(addDays(parseISO(day), differenceInCalendarDays(parseISO(to), parseISO(from))));

/** The days of a calendar page, whole weeks from Monday, with nothing for days of the neighbouring months. */
export const getMonthDays = (month: string) => {
  const start = startOfMonth(parseISO(month));
  const end = endOfMonth(start);
  return eachDayOfInterval({ start: startOfISOWeek(start), end: endOfISOWeek(end) }).map((date) =>
    date >= start && date <= end ? formatDateToISO(date) : null
  );
};

/** The first and the last day of a month. */
export const getMonthRange = (day: string) => ({
  from: formatDateToISO(startOfMonth(parseISO(day))),
  to: formatDateToISO(endOfMonth(parseISO(day))),
});

/** Every day from so many months before `day` to so many months after it. */
export const getDaysAround = (day: string, monthsBefore: number, monthsAfter: number) =>
  eachDayOfInterval({ start: addMonths(parseISO(day), -monthsBefore), end: addMonths(parseISO(day), monthsAfter) }).map(formatDateToISO);

/** So many days, `day` included. */
export const getNextDays = (day: string, count: number) =>
  Array.from({ length: count }, (_, index) => formatDateToISO(addDays(parseISO(day), index)));

/** Every day from `from` to `to`. */
export const getDays = (from: string, to: string) =>
  eachDayOfInterval({ start: parseISO(from), end: parseISO(to) }).map(formatDateToISO);

/** How many months later the month of `day` is than the one of `today`. */
export const monthsUntil = (day: string, today: string) => differenceInCalendarMonths(parseISO(day), parseISO(today));

/** The first day of the month that is so many months later. */
export const shiftMonth = (month: string, by: number) => formatDateToISO(addMonths(startOfMonth(parseISO(month)), by));

// These take the language or `t` as an argument, because React Compiler keeps results that depend on nothing else.

/** "piątek, 4 grudnia" or "Friday, December 4" */
export const formatDay = (day: string, language: string) =>
  language === 'pl' ? format(parseISO(day), 'EEEE, d MMMM', { locale: pl }) : format(parseISO(day), 'EEEE, MMMM d', { locale: enUS });

/** "9:41" or "1:05:00" */
export const formatCountdown = (seconds: number) => {
  const [hours, minutes, rest] = [Math.floor(seconds / 3600), Math.floor(seconds / 60) % 60, seconds % 60];
  const two = (value: number) => String(value).padStart(2, '0');
  return hours ? `${hours}:${two(minutes)}:${two(rest)}` : `${minutes}:${two(rest)}`;
};

/** "23–27 grudnia", "29 grudnia – 3 stycznia" or "December 23–27" */
export const formatDayRange = (from: string, to: string, language: string) => {
  const isPolish = language === 'pl';
  const write = (day: string, pattern: string) => format(parseISO(day), pattern, { locale: isPolish ? pl : enUS });
  const whole = isPolish ? 'd MMMM' : 'MMMM d';
  if (from >= to) return write(to, whole);
  if (from.slice(0, 7) !== to.slice(0, 7)) return `${write(from, whole)} – ${write(to, whole)}`;
  return isPolish ? `${write(from, 'd')}–${write(to, whole)}` : `${write(from, whole)}–${write(to, 'd')}`;
};

/** "dziś", "jutro", "piątek" and, from a week on, "piątek, 4 grudnia" */
export const formatNearDay = (day: string, today: string, language: string, t: TFunction) => {
  const days = daysUntil(day, today);
  if (days === 0) return t('today');
  if (days === 1) return t('tomorrow');
  return days > 1 && days < 7 ? format(parseISO(day), 'EEEE', { locale: language === 'pl' ? pl : enUS }) : formatDay(day, language);
};

/** "Dziś", "Czwartek 24" or, in another month, "Piątek 1 stycznia" */
export const formatDayTitle = (day: string, today: string, language: string, t: TFunction) => {
  if (Math.abs(daysUntil(day, today)) <= 1) return capitalize(formatRelativeDay(day, today, t));
  const isPolish = language === 'pl';
  const style = monthsUntil(day, today) === 0 ? 'EEEE d' : isPolish ? 'EEEE d MMMM' : 'EEEE, MMMM d';
  return capitalize(format(parseISO(day), style, { locale: isPolish ? pl : enUS }));
};

/** "grudzień 2026" or "December 2026". The year is left out when it is the same as in `today`. */
export const formatMonth = (day: string, language: string, today = '') =>
  format(parseISO(day), day.slice(0, 4) === today.slice(0, 4) ? 'LLLL' : 'LLLL yyyy', { locale: language === 'pl' ? pl : enUS });

/** "czas środkowoeuropejski" or "Central European Time" */
export function formatTimezone(timezone: string, language: string) {
  const parts = new Intl.DateTimeFormat(language, { timeZone: timezone, timeZoneName: 'longGeneric' }).formatToParts();
  // The name comes after the date, sometimes in many parts.
  const start = parts.findIndex(({ type }) => type === 'timeZoneName');
  return parts.slice(start).map(({ value }) => value).join('');
}

/** "jutro", "za 4 dni", "3 tygodnie temu" */
export const formatRelativeDay = (day: string, today: string, t: TFunction) => {
  const days = daysUntil(day, today);
  if (days === 0) return t('today');
  if (days === 1) return t('tomorrow');
  if (days === -1) return t('yesterday');
  if (days > 0) return t('in_days', { count: days });
  if (days > -14) return t('days_ago', { count: -days });
  if (days > -60) return t('weeks_ago', { count: Math.floor(-days / 7) });
  return t('months_ago', { count: Math.floor(-days / 30) });
};
