import type { ListItemDTO } from '@/data/list';
import { mealsAhead } from '@/data/list-rows';
import { daysUntil } from '@/date-tools';

/** What does not stay fresh for long, by the ids of the catalogue. */
const FRESH = ['warzywa-i-owoce', 'pieczywo', 'nabial-i-jajka', 'mieso', 'ryby'];

/** In how many days something fresh is needed, when it is better to buy it later. Otherwise 0. */
export function daysToWait(row: ListItemDTO, today: string) {
  const [nearest] = mealsAhead(row, today);
  const days = nearest && FRESH.includes(row.product.aisle) ? daysUntil(nearest.date, today) : 0;
  return days >= 3 ? days : 0;
}

type Aisle = { id: string; name: string };
/** `days` until the nearest dish, when it is better bought later. Otherwise 0. */
export type AisleRows = { aisle?: Aisle; items: { row: ListItemDTO; days: number }[] };

/**
 * Aisles with their rows. Those better bought later are the last in the aisle. A tick never moves a row. Without the
 * names of the aisles all rows are there anyway, in one group.
 */
export function arrange(rows: ListItemDTO[], aisles: Aisle[], today: string): AisleRows[] {
  const items = rows.map((row) => ({ row, days: daysToWait(row, today) }));
  const groups = aisles.length
    ? aisles.map((aisle) => ({ aisle, items: items.filter(({ row }) => row.product.aisle === aisle.id).sort((one, other) => one.days - other.days) }))
    : [{ items }];
  return groups.filter((group) => group.items.length > 0);
}
