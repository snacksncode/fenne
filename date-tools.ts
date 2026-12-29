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

export const formatDateToISO = (date: Date) => {
  return formatISO(date, { representation: 'date' });
};

export const millisecondsUntilNextDay = (now: Date) => {
  return startOfDay(addDays(now, 1)).getTime() - now.getTime();
};

export const toDay = (timestamp: string) => formatDateToISO(parseISO(timestamp));

export const dayOfMonth = (day: string) => Number(day.slice(-2));

export const getWeekday = (day: string) => getISODay(parseISO(day)) - 1;

export const daysUntil = (day: string, today: string) => differenceInCalendarDays(parseISO(day), parseISO(today));

export const shiftDay = (day: string, from: string, to: string) =>
  formatDateToISO(addDays(parseISO(day), differenceInCalendarDays(parseISO(to), parseISO(from))));

export const getMonthRange = (day: string) => ({
  from: formatDateToISO(startOfMonth(parseISO(day))),
  to: formatDateToISO(endOfMonth(parseISO(day))),
});

export const getDays = (from: string, to: string) =>
  eachDayOfInterval({ start: parseISO(from), end: parseISO(to) }).map(formatDateToISO);

export const monthsUntil = (day: string, today: string) => differenceInCalendarMonths(parseISO(day), parseISO(today));

export const shiftMonth = (month: string, by: number) => formatDateToISO(addMonths(startOfMonth(parseISO(month)), by));

const DAY_ZERO = Date.UTC(2024, 0, 1);
const DAY_MS = 86_400_000;

export const toDayNumber = (day: string) => Math.round((Date.parse(`${day}T00:00:00Z`) - DAY_ZERO) / DAY_MS);
export const fromDayNumber = (number: number) => new Date(DAY_ZERO + number * DAY_MS).toISOString().slice(0, 10);

export const weekOfDay = (day: number) => {
  'worklet';
  return Math.floor(day / 7);
};
export const monthOfDay = (day: number) => {
  'worklet';
  const date = new Date(DAY_ZERO + day * DAY_MS);
  return (date.getUTCFullYear() - 2024) * 12 + date.getUTCMonth();
};
export const firstDayOf = (month: number) => {
  'worklet';
  return Math.round((Date.UTC(2024, month, 1) - DAY_ZERO) / DAY_MS);
};
export const weeksOfMonth = (month: number) => {
  'worklet';
  return weekOfDay(firstDayOf(month + 1) - 1) - weekOfDay(firstDayOf(month)) + 1;
};

export const formatDay = (day: string, language: string) =>
  language === 'pl' ? format(parseISO(day), 'EEEE, d MMMM', { locale: pl }) : format(parseISO(day), 'EEEE, MMMM d', { locale: enUS });

export const formatWeekday = (day: string, language: string) => format(parseISO(day), 'EEEE', { locale: language === 'pl' ? pl : enUS });

export const formatCountdown = (seconds: number) => {
  const [hours, minutes, rest] = [Math.floor(seconds / 3600), Math.floor(seconds / 60) % 60, seconds % 60];
  const two = (value: number) => String(value).padStart(2, '0');
  return hours ? `${hours}:${two(minutes)}:${two(rest)}` : `${minutes}:${two(rest)}`;
};

const formatRange = (from: string, to: string, language: string, month: 'MMMM' | 'MMM', dash: string) => {
  const isPolish = language === 'pl';
  const write = (day: string, pattern: string) => format(parseISO(day), pattern, { locale: isPolish ? pl : enUS });
  const whole = isPolish ? `d ${month}` : `${month} d`;
  if (from >= to) return write(to, whole);
  if (from.slice(0, 7) !== to.slice(0, 7)) return `${write(from, whole)}${dash}${write(to, whole)}`;
  return isPolish ? `${write(from, 'd')}–${write(to, whole)}` : `${write(from, whole)}–${write(to, 'd')}`;
};
export const formatDayRange = (from: string, to: string, language: string) => formatRange(from, to, language, 'MMMM', ' – ');
export const formatShortDayRange = (from: string, to: string, language: string) => formatRange(from, to, language, 'MMM', '–');

export const getMonday = (day: string) => formatDateToISO(startOfISOWeek(parseISO(day)));

export const formatMonth = (day: string, language: string, today = '') =>
  format(parseISO(day), day.slice(0, 4) === today.slice(0, 4) ? 'LLLL' : 'LLLL yyyy', { locale: language === 'pl' ? pl : enUS });

export function formatTimezone(timezone: string, language: string) {
  const parts = new Intl.DateTimeFormat(language, { timeZone: timezone, timeZoneName: 'longGeneric' }).formatToParts();
  const start = parts.findIndex(({ type }) => type === 'timeZoneName');
  return parts.slice(start).map(({ value }) => value).join('');
}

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
