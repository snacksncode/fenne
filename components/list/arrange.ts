import type { ListItemDTO } from '@/data/list';
import { daysUntil } from '@/date-tools';

/** What does not stay fresh for long, by the ids of the catalogue. */
const FRESH = ['warzywa-i-owoce', 'pieczywo', 'nabial-i-jajka', 'mieso', 'ryby'];

/** Meals still ahead, the nearest first and each only once. */
export const mealsAhead = ({ meals }: Pick<ListItemDTO, 'meals'>, today: string) =>
  meals.filter(
    ({ name, date }, index) => date >= today && meals.findIndex((meal) => meal.name === name && meal.date === date) === index
  );

/** In how many days something fresh is needed, when it is better to buy it later. Otherwise 0. */
export function daysToWait(row: ListItemDTO, today: string) {
  const [nearest] = mealsAhead(row, today);
  const days = nearest && FRESH.includes(row.product.aisle) ? daysUntil(nearest.date, today) : 0;
  return days >= 3 ? days : 0;
}

type Aisle = { id: string; name: string };
export type ListEntry = { type: 'aisle'; aisle: Aisle } | { type: 'row'; row: ListItemDTO };

/**
 * Aisles with their rows. Those better bought later are the last in the aisle. A tick never moves a row. Without the
 * names of the aisles the rows are there anyway.
 */
export function arrange(rows: ListItemDTO[], aisles: Aisle[], today: string): ListEntry[] {
  if (!aisles.length) return rows.map((row) => ({ type: 'row', row }));
  return aisles.flatMap((aisle) => {
    const inAisle = rows
      .filter(({ product }) => product.aisle === aisle.id)
      .sort((one, other) => daysToWait(one, today) - daysToWait(other, today));
    if (!inAisle.length) return [];
    return [{ type: 'aisle' as const, aisle }, ...inAisle.map((row) => ({ type: 'row' as const, row }))];
  });
}
