import { isDeepEqual, uniqueBy } from 'remeda';
import type { ListItemDTO } from '@/data/list';
import type { MealDTO } from '@/data/meals';
import type { BaseUnit } from '@/data/products';
import {
  countMissing, emptyPurchase, homeOf, totalOf, type BuyQuantity, type NeedingMealDTO, type Purchase, type ShoppingAnswer, type ShoppingItem,
} from '@/data/shopping-math';

/** The shopping from the Menu as the server counts it, what a person decides about it, and what both together mean for a row. */

type PlannedProductDTO = {
  product: ShoppingItem['product'];
  /** By the chosen meals, in the product's unit. */
  needed: number;
  meals: NeedingMealDTO[];
};

/** Something at home. Fresh and frozen food of one product are two items. */
export type CheckItemDTO = PlannedProductDTO & {
  frozen: boolean;
  /** Empty means "some, unknown". */
  amount: number | null;
  since: string | null;
  /** The time of "przypomnij" has passed. */
  reminder: boolean;
};

export type BuyItemDTO = PlannedProductDTO & {
  unit: BaseUnit;
  packs: number | null;
  amount: number | null;
  pack_size: number | null;
  needed_amount: number | null;
  loose: Record<string, number>;
};

export type ShoppingPreviewDTO = {
  /** Empty when nothing is planned. */
  last_planned_date: string | null;
  check: { review: CheckItemDTO[]; spices: CheckItemDTO[]; have: CheckItemDTO[] };
  buy: BuyItemDTO[];
  /** Neither to buy nor to look at, only because an answer says that it is at home. */
  covered: CheckItemDTO[];
};

/** Everything decided before "Dodaj na Listę". It lives only on this phone. */
export type Draft = {
  /** The id of the shopping once it is saved. A repeated one saves nothing. */
  id: string;
  startedAt: number;
  until: string | null;
  answers: ShoppingAnswer[];
  /** Products left for another time. */
  skipped: number[];
  /** Ticked in "Przypomnienia". Nothing there is ticked before somebody does it. */
  wanted?: number[];
  quantities: Record<number, BuyQuantity>;
  /** What was decided about something at home before it was ticked as missing, to come back to. */
  before?: Record<number, { answers: ShoppingAnswer[]; isSkipped: boolean }>;
  /** On its way to the server, which may have saved it even when the answer was lost. */
  sent?: Run;
};

/** What "Dodaj na Listę" sends. */
type Run = {
  until: string | null;
  answers: ShoppingAnswer[];
  items: ({ product_id: number } & Partial<{ packs: number; amount: number; extra: true }>)[];
};

/** A preview by products, with the day and the answers it was counted for. */
export type Counted = { until: string | null; answers: ShoppingAnswer[]; last_planned_date: string | null; items: ShoppingItem[] };

export function itemsOf({ check, buy, covered }: ShoppingPreviewDTO): ShoppingItem[] {
  const atHome = [
    ...check.review.map((item) => ({ ...item, group: 'review' as const })),
    ...check.spices.map((item) => ({ ...item, group: 'spices' as const })),
    ...[...check.have, ...covered].map((item) => ({ ...item, group: 'have' as const })),
  ];
  const all = [...buy.map((item) => ({ ...item, group: item.meals.length > 0 ? ('buy' as const) : ('reminder' as const) })), ...atHome];
  return uniqueBy(all, ({ product }) => product.id).map(({ product, needed, meals, group }) => {
    const missing = buy.find((item) => item.product.id === product.id);
    return {
      product, needed, meals, group,
      isLate: false,
      isReminder: group === 'reminder',
      parts: atHome.filter((item) => item.product.id === product.id).map(({ frozen, amount, reminder }) => ({ frozen, amount, reminder })),
      missing: missing ? purchaseOf(missing) : null,
    };
  });
}
const purchaseOf = ({ unit, packs, amount, pack_size, needed_amount, loose }: BuyItemDTO): Purchase => ({ unit, packs, amount, pack_size, needed_amount, loose });

/** Rows on the screen stay where they are, also when something is corrected or the other person shops at the same time. */
export function keepPlaces(shown: Counted | undefined, next: Counted): Counted {
  if (shown?.until !== next.until) return next;
  const same = (one: ShoppingItem) => (other: ShoppingItem) => one.product.id === other.product.id;
  return {
    ...next,
    items: [
      ...shown.items.map((item) => {
        const now = next.items.find(same(item));
        return now ? { ...now, group: item.group, isLate: item.isLate } : { ...item, missing: null };
      }),
      ...next.items.filter((item) => !shown.items.some(same(item))).map((item) => ({ ...item, isLate: true })),
    ],
  };
}

export const about = (answers: ShoppingAnswer[], productId: number) => answers.filter(({ product_id }) => product_id === productId);
export const isZero = (quantity: BuyQuantity) => ('packs' in quantity ? quantity.packs : quantity.amount) <= 0;

/** A reminder only suggests, so it waits for a tick. What the meals need is ticked at once. */
const isWaiting = ({ wanted }: Draft, { isReminder, product }: ShoppingItem) => isReminder && !wanted?.includes(product.id);

export type ShoppingLine = ReturnType<typeof decide>;

/** One product with everything that was decided about it, also before the server has counted it. */
export function decide(draft: Draft, counted: Counted, item: ShoppingItem, row: ListItemDTO | undefined) {
  const { id, unit, pack_size } = item.product;
  const answers = about(draft.answers, id);
  const home = homeOf(item, answers);
  const isReminded = item.parts.some(({ reminder }) => reminder) && answers.every(({ answer }) => answer === 'gone');
  const isCounted = isDeepEqual(about(counted.answers, id), answers);
  const missing = isCounted ? item.missing : countMissing(item, home, row, isReminded);
  const quantity: BuyQuantity | undefined = draft.quantities[id];
  const isWanted = !!missing || !!quantity?.extra;
  const { extra: _, ...numbers } = quantity ?? {};
  const buy: Purchase | null = isWanted
    ? { ...(missing ?? emptyPurchase(unit, pack_size)), ...(quantity && { packs: null, amount: null, ...numbers }) }
    : null;
  return {
    ...item,
    home,
    /** Fresh and frozen together. Empty means "some, unknown". */
    atHome: totalOf(home),
    /** Its open row on the list. */
    row,
    isNeeded: !!missing,
    isChosen: isWanted && !draft.skipped.includes(id) && !isWaiting(draft, item),
    /** What goes on the list. */
    buy,
    /** The amount was written here and not counted. */
    isChanged: !!quantity,
  };
}

export function plannedIn({ until, last_planned_date: last, items }: Counted, meals: MealDTO[] = []) {
  if (!last) return 'none';
  const hasMeals =
    !until ||
    until >= last ||
    items.some((item) => item.meals.length > 0) ||
    // A meal can also need nothing that is ever bought.
    meals.some(({ date }) => date <= until);
  return hasMeals ? 'here' : 'later';
}

export function chosenIn(draft: Draft, { items }: Counted): Run {
  const { until, answers, skipped, quantities } = draft;
  const waiting = items.filter((item) => isWaiting(draft, item)).map(({ product }) => product.id);
  const missing = items.filter((item) => item.missing).map(({ product }) => product.id);
  const extra = Object.keys(quantities).map(Number).filter((id) => quantities[id]!.extra);
  return {
    until,
    answers,
    items: [...new Set([...missing, ...extra])].filter((id) => !skipped.includes(id) && !waiting.includes(id)).map((product_id) => ({ product_id, ...quantities[product_id] })),
  };
}
