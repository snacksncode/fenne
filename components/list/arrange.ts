import type { ListItemDTO } from '@/data/list';
import { mealsAhead } from '@/data/list-rows';
import { daysUntil } from '@/date-tools';

const FRESH = ['warzywa-i-owoce', 'pieczywo', 'nabial-i-jajka', 'mieso', 'ryby'];

export function daysToWait(row: ListItemDTO, today: string) {
  const [nearest] = mealsAhead(row, today);
  const days = nearest && FRESH.includes(row.product.aisle) ? daysUntil(nearest.date, today) : 0;
  return days >= 3 ? days : 0;
}

type Aisle = { id: string; name: string };
export type AisleRows = { aisle?: Aisle; items: { row: ListItemDTO; days: number }[] };

export function arrange(rows: ListItemDTO[], aisles: Aisle[], today: string): AisleRows[] {
  const items = rows.map((row) => ({ row, days: daysToWait(row, today) }));
  const groups = aisles.length
    ? aisles.map((aisle) => ({ aisle, items: items.filter(({ row }) => row.product.aisle === aisle.id).sort((one, other) => one.days - other.days) }))
    : [{ items }];
  return groups.filter((group) => group.items.length > 0);
}
