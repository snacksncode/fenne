/// <reference types="jest" />
import { getMonthDays, shiftMonth } from './date-tools';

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
