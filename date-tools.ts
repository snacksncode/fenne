import type { TFunction } from 'i18next';
import {
  differenceInCalendarDays,
  differenceInCalendarMonths,
  format,
  addDays,
  addMonths,
  eachDayOfInterval,
  startOfISOWeek,
  startOfMonth,
  startOfDay,
  endOfMonth,
  formatISO,
  getISODay,
  parseISO,
} from 'date-fns';
import { enUS } from 'date-fns/locale/en-US';
import { pl } from 'date-fns/locale/pl';

// Date -> 2025-05-24
export const formatDateToISO = (date: Date) => {
  return formatISO(date, { representation: 'date' });
};

// Use local calendar midnight so daylight-saving days may be 23 or 25 hours.
export const millisecondsUntilNextDay = (now: Date) => {
  return startOfDay(addDays(now, 1)).getTime() - now.getTime();
};

/** The day of a moment on this phone, 2025-05-24. */
export const toDay = (timestamp: string) => formatDateToISO(parseISO(timestamp));

/** 24 for 2025-05-24. */
export const dayOfMonth = (day: string) => Number(day.slice(-2));

/** 0 for Monday, 6 for Sunday. */
export const getWeekday = (day: string) => getISODay(parseISO(day)) - 1;

/** How many days are left from `today` to `day`. */
export const daysUntil = (day: string, today: string) => differenceInCalendarDays(parseISO(day), parseISO(today));

/** Moves `day` by as many days as there are between `from` and `to`. */
export const shiftDay = (day: string, from: string, to: string) =>
  formatDateToISO(addDays(parseISO(day), differenceInCalendarDays(parseISO(to), parseISO(from))));

/** The first and the last day of a month. */
export const getMonthRange = (day: string) => ({
  from: formatDateToISO(startOfMonth(parseISO(day))),
  to: formatDateToISO(endOfMonth(parseISO(day))),
});

/** Every day from `from` to `to`. */
export const getDays = (from: string, to: string) =>
  eachDayOfInterval({ start: parseISO(from), end: parseISO(to) }).map(formatDateToISO);

/** How many months later the month of `day` is than the one of `today`. */
export const monthsUntil = (day: string, today: string) => differenceInCalendarMonths(parseISO(day), parseISO(today));

/** The first day of the month that is so many months later. */
export const shiftMonth = (month: string, by: number) => formatDateToISO(addMonths(startOfMonth(parseISO(month)), by));

// Days and months as numbers, so that a gesture can count them without the JS thread. Day 0 is Monday, 1 January 2024.
const DAY_ZERO = Date.UTC(2024, 0, 1);
const DAY_MS = 86_400_000;

export const toDayNumber = (day: string) => Math.round((Date.parse(`${day}T00:00:00Z`) - DAY_ZERO) / DAY_MS);
export const fromDayNumber = (number: number) => new Date(DAY_ZERO + number * DAY_MS).toISOString().slice(0, 10);

/** The week of a day. Day 0 begins week 0. */
export const weekOfDay = (day: number) => {
  'worklet';
  return Math.floor(day / 7);
};
/** The month of a day. January 2024 is month 0. */
export const monthOfDay = (day: number) => {
  'worklet';
  const date = new Date(DAY_ZERO + day * DAY_MS);
  return (date.getUTCFullYear() - 2024) * 12 + date.getUTCMonth();
};
/** The first day of a month. */
export const firstDayOf = (month: number) => {
  'worklet';
  return Math.round((Date.UTC(2024, month, 1) - DAY_ZERO) / DAY_MS);
};
/** How many weeks a month has a part of: from 4 to 6. */
export const weeksOfMonth = (month: number) => {
  'worklet';
  return weekOfDay(firstDayOf(month + 1) - 1) - weekOfDay(firstDayOf(month)) + 1;
};

// These take the language or `t` as an argument, because React Compiler keeps results that depend on nothing else.

/** "piątek, 4 grudnia" or "Friday, December 4" */
export const formatDay = (day: string, language: string) =>
  language === 'pl' ? format(parseISO(day), 'EEEE, d MMMM', { locale: pl }) : format(parseISO(day), 'EEEE, MMMM d', { locale: enUS });

/** "piątek" or "Friday" */
export const formatWeekday = (day: string, language: string) => format(parseISO(day), 'EEEE', { locale: language === 'pl' ? pl : enUS });

/** "9:41" or "1:05:00" */
export const formatCountdown = (seconds: number) => {
  const [hours, minutes, rest] = [Math.floor(seconds / 3600), Math.floor(seconds / 60) % 60, seconds % 60];
  const two = (value: number) => String(value).padStart(2, '0');
  return hours ? `${hours}:${two(minutes)}:${two(rest)}` : `${minutes}:${two(rest)}`;
};

/** What both days have in common is written once. */
const formatRange = (from: string, to: string, language: string, month: 'MMMM' | 'MMM', dash: string) => {
  const isPolish = language === 'pl';
  const write = (day: string, pattern: string) => format(parseISO(day), pattern, { locale: isPolish ? pl : enUS });
  const whole = isPolish ? `d ${month}` : `${month} d`;
  if (from >= to) return write(to, whole);
  if (from.slice(0, 7) !== to.slice(0, 7)) return `${write(from, whole)}${dash}${write(to, whole)}`;
  return isPolish ? `${write(from, 'd')}–${write(to, whole)}` : `${write(from, whole)}–${write(to, 'd')}`;
};
/** "23–27 grudnia", "29 grudnia – 3 stycznia" or "December 23–27" */
export const formatDayRange = (from: string, to: string, language: string) => formatRange(from, to, language, 'MMMM', ' – ');
/** "23–29 gru", "23 gru–3 sty" or "Dec 23–29", for a small button */
export const formatShortDayRange = (from: string, to: string, language: string) => formatRange(from, to, language, 'MMM', '–');

/** The Monday of the week of `day`. */
export const getMonday = (day: string) => formatDateToISO(startOfISOWeek(parseISO(day)));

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
