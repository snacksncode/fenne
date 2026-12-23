import { countBy } from 'remeda';

/** The dots of a calendar: how many meals each day has. */
export const useMealMarks = (meals: { date: string }[] = []): Record<string, number> => countBy(meals, ({ date }) => date);
