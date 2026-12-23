import { queryOptions, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { nanoid } from 'nanoid/non-secure';
import { pick } from 'remeda';
import { keys, refresh, type Resource } from '@/data/keys';
import type { MealDTO } from '@/data/meals';
import type { BaseUnit, ProductDTO } from '@/data/products';
import { shiftDay, toDay } from '@/date-tools';
import { api, apiFor } from '@/lib/api';
import { defineChange, useChange, useQueryWithChanges } from '@/lib/changes';
import { createOnce } from '@/lib/create-once';

export type HomeItemDTO = {
  product: {
    id: number;
    name: string;
    aisle: string;
    unit: BaseUnit;
    remind: boolean;
    pack_size: number | null;
  };
  /** Amounts are in the product's unit; empty means "some, unknown". */
  fresh: number | null;
  frozen: number | null;
  /** What planned meals wait for. */
  needed: number;
  /** What they need in measures that cannot be converted, e.g. { pęczek: 1 }. */
  loose: Record<string, number>;
  free: number | null;
  /** The day from which the time in `expires_on` counts. */
  since: string | null;
  expires_on: string | null;
  last_bought_on: string | null;
  meals: MealDTO[];
};

export type MovementDTO = {
  id: number;
  /** The id chosen by the phone for a change made in "W domu". */
  request_id: string | null;
  kind: 'purchase' | 'added' | 'set' | 'have' | 'move' | 'cook' | 'expire';
  amount: number | null;
  unit: string | null;
  occurred_at: string;
  since: string | null;
  by_hand: boolean;
  frozen: boolean;
  undone: boolean;
  /** The recipe's own words, for something that has no conversion. */
  label: string | null;
  user: { id: number; name: string } | null;
  meal: MealDTO | null;
};

export type StockUnit = 'g' | 'kg' | 'ml' | 'l' | 'szt.';

type StockAction = { request_id: string; at: string };
/** `since` is the day it was bought, when it was not today. */
type Correction = { amount: number; unit: StockUnit; frozen?: boolean; since?: string };
/** `product` lets the phone show something that was not at home before. */
type StockChange = { product_id: number; product?: HomeItemDTO['product'] } & StockAction &
  (({ kind: 'set' } & Correction) | { kind: 'have'; since?: string });

// Chosen once, before sending, so that a repeated request changes nothing.
const newAction = (): StockAction => ({ request_id: nanoid(), at: new Date().toISOString() });

const act = ({ product_id, product: _, ...action }: StockChange, householdId?: number) =>
  apiFor(householdId).post<MovementDTO>(`/home/${product_id}/actions`, action);

export const homeQuery = queryOptions({
  queryKey: keys.home,
  queryFn: () => api.get<HomeItemDTO[]>('/home'),
  staleTime: Infinity,
});

/** What is at home, together with changes that wait for a connection. */
export const useHome = () => useQueryWithChanges(homeQuery);

/** Shows a change until the server has counted it. */
export function applyStockChange(items: HomeItemDTO[], change: StockChange) {
  const isKnown = items.some(({ product }) => product.id === change.product_id);
  const all = isKnown || !change.product ? items : [...items, nothingOf(change.product)];
  return all.flatMap((item) => {
    if (item.product.id !== change.product_id) return item;

    let { fresh, frozen } = item;
    if (change.kind === 'have') fresh = fresh === 0 ? null : fresh;
    else if (change.frozen) frozen = inProductUnit(item, change);
    else fresh = inProductUnit(item, change);
    if (fresh === 0 && frozen === 0) return [];

    const known = fresh !== null && frozen !== null;
    const next = { ...item, fresh, frozen, free: known ? Math.max(fresh! + frozen! - item.needed, 0) : null };
    const isRenewed = change.kind === 'have' || (!change.frozen && change.amount > 0);
    if (!isRenewed) return fresh === 0 ? { ...next, expires_on: null } : next;

    const since = change.since ?? toDay(change.at);
    const { expires_on } = item;
    return { ...next, since, expires_on: item.since && expires_on && shiftDay(expires_on, item.since, since) };
  });
}

const nothingOf = (product: HomeItemDTO['product']): HomeItemDTO => ({
  product, fresh: 0, frozen: 0, needed: 0, loose: {}, free: 0, since: null, expires_on: null, last_bought_on: null, meals: [],
});

/** Empty when only the server can convert it. */
function inProductUnit({ product }: HomeItemDTO, { amount, unit }: Correction) {
  if (amount === 0 || unit === product.unit) return amount;
  return (unit === 'kg' && product.unit === 'g') || (unit === 'l' && product.unit === 'ml') ? amount * 1000 : null;
}

const stockChange = defineChange<HomeItemDTO[], StockChange>({
  name: 'home.stock',
  queryKey: keys.home,
  changes: ['home'],
  send: act,
  apply: applyStockChange,
});

/** Works without a connection. */
function useStockChange() {
  const client = useQueryClient();
  const { data: items = [] } = useHome();
  const change = useChange(stockChange);
  return (product_id: number, kind: ({ kind: 'set' } & Correction) | { kind: 'have'; since?: string }) => {
    const known = items.find((item) => item.product.id === product_id)?.product;
    const product = known ?? client.getQueryData<ProductDTO[]>(keys.products)?.find(({ id }) => id === product_id);
    change({ product_id, product: product && pick(product, ['id', 'name', 'aisle', 'unit', 'remind', 'pack_size']), ...kind, ...newAction() });
  };
}

/** Sets the amount; 0 is "Nie ma". */
export const useSetStock = () => {
  const change = useStockChange();
  return (product_id: number, correction: Correction) => change(product_id, { kind: 'set', ...correction });
};

/** Nothing in the freezer runs out of time, so there is nothing that "Mamy" could start again. */
export const isOnlyFrozen = (item: HomeItemDTO | undefined) => !!item && item.fresh === 0 && item.frozen !== 0;

/** "Mamy": it is there and its time starts again. For the server it is about the fresh part, which it would make up. */
export const useConfirmStock = () => {
  const change = useStockChange();
  const { data: items } = useHome();
  return (product_id: number, since?: string) => {
    if (isOnlyFrozen(items?.find(({ product }) => product.id === product_id))) return;
    change(product_id, { kind: 'have', since });
  };
};

const useHomeChange = <Variables>(
  send: (variables: Variables) => Promise<MovementDTO>,
  changes: Resource = 'home'
) => {
  const client = useQueryClient();
  return useMutation({ mutationFn: send, onSuccess: () => refresh(client, changes) });
};

/** For changes that need a connection. Sent again after a lost answer, one stays the same entry. */
const actOnce = (product_id: number, action: object) =>
  createOnce<MovementDTO>(`/home/${product_id}/actions`, action, { at: new Date().toISOString() });

/** Something that was not bought, e.g. apples from parents. Without an amount it is "some". */
export const useAddStock = () =>
  useHomeChange(({ product_id, ...added }: { product_id: number } & Partial<Omit<Correction, 'frozen'>>) =>
    actOnce(product_id, { kind: 'added', ...added })
  );

/** Into the freezer or out of it; without an amount, everything. */
export const useMoveStock = () =>
  useHomeChange(
    ({ product_id, ...move }: { product_id: number; frozen: boolean } & Partial<Pick<Correction, 'amount' | 'unit'>>) =>
      actOnce(product_id, { kind: 'move', ...move })
  );

/** The history of a product without undone entries, the newest first. */
export const useMovements = (productId: number) =>
  useQuery({
    queryKey: keys.movements(productId),
    queryFn: () => api.get<MovementDTO[]>(`/products/${productId}/movements`),
    staleTime: Infinity,
  });

/** Undoes an entry of the history or, with `undone: false`, brings it back. A purchase also unticks its row on the list. */
export const useUndoMovement = () =>
  useHomeChange(
    ({ id, undone }: { id: number; undone: boolean }) => api.put<MovementDTO>(`/movements/${id}/undone`, { undone }),
    'purchases'
  );
