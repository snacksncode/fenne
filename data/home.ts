import { queryOptions, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { nanoid } from 'nanoid/non-secure';
import { omit, pick } from 'remeda';
import { keys, refresh, refreshFirst } from '@/data/keys';
import type { ListUnit } from '@/data/list';
import type { MealDTO } from '@/data/meals';
import { createProduct, updateProduct, type BaseUnit, type ProductDTO, type ProductOption } from '@/data/products';
import { shiftDay, toDay } from '@/date-tools';
import { api, apiFor } from '@/lib/api';
import { defineChange, readWithChanges, useChange, useQueryWithChanges } from '@/lib/changes';
import { createOnce } from '@/lib/create-once';

export type HomeItemDTO = {
  product: {
    id: number;
    name: string;
    aisle: string;
    unit: BaseUnit;
    remind: boolean;
    shows_at_home: boolean;
    pack_size: number | null;
  };
  /** Amounts are in the product's unit; empty means "some, unknown". */
  fresh: number | null;
  frozen: number | null;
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

type StockAction = { request_id: string; at: string };
/** `since` is the day it was bought, when it was not today. */
type Correction = { amount: number; unit: ListUnit; frozen?: boolean; since?: string };
/** `product` lets the phone show something that was not at home before. */
type StockChange = { product_id: number; product?: HomeItemDTO['product'] } & StockAction & StockStep;
type StockStep =
  | ({ kind: 'set' } & Correction)
  | { kind: 'have'; since?: string }
  /** `left` is what there will be afterwards, because moving once more what has already been moved would be wrong. */
  | { kind: 'move'; frozen: boolean; amount?: number; unit?: ListUnit; left: Stock };
export type Stock = Pick<HomeItemDTO, 'fresh' | 'frozen'>;

// Chosen once, before sending, so that a repeated request changes nothing.
const newAction = (): StockAction => ({ request_id: nanoid(), at: new Date().toISOString() });

const act = ({ product_id, ...change }: StockChange, householdId?: number) =>
  apiFor(householdId).post<MovementDTO>(`/home/${product_id}/actions`, omit(change, ['product', 'left']));

export const homeQuery = queryOptions({
  queryKey: keys.home,
  queryFn: ({ signal }) => api.get<HomeItemDTO[]>('/home', signal),
  staleTime: Infinity,
});

/** What is at home, together with changes that wait for a connection. */
export const useHome = () => useQueryWithChanges(homeQuery);
/** The same without what is counted only for a reminder, such as toilet paper. */
export const useShownHome = () => useQueryWithChanges(homeQuery, onlyShown);
const onlyShown = (items: HomeItemDTO[]) => items.filter(({ product }) => product.shows_at_home);

/** Shows a change until the server has counted it. */
export function applyStockChange(items: HomeItemDTO[], change: StockChange) {
  const isKnown = items.some(({ product }) => product.id === change.product_id);
  const all = isKnown || !change.product ? items : [...items, nothingOf(change.product)];
  return all.flatMap((item) => {
    if (item.product.id !== change.product_id) return item;

    let { fresh, frozen } = item;
    if (change.kind === 'have') fresh = fresh === 0 && frozen === 0 ? null : fresh;
    else if (change.kind === 'move') ({ fresh, frozen } = change.left);
    else if (change.frozen) frozen = inProductUnit(item, change);
    else fresh = inProductUnit(item, change);
    if (fresh === 0 && frozen === 0) return [];

    const next = { ...item, fresh, frozen };
    const isRenewed = change.kind === 'have' || (!change.frozen && change.amount !== 0);
    if (!isRenewed) return fresh === 0 ? { ...next, expires_on: null } : next;

    const since = ('since' in change && change.since) || toDay(change.at);
    const { expires_on } = item;
    return { ...next, since, expires_on: item.since && expires_on && shiftDay(expires_on, item.since, since) };
  });
}

const nothingOf = (product: HomeItemDTO['product']): HomeItemDTO => ({
  product, fresh: 0, frozen: 0, since: null, expires_on: null, last_bought_on: null, meals: [],
});

/** Empty when only the server can convert it. */
function inProductUnit({ product }: HomeItemDTO, { amount, unit }: Correction) {
  if (amount === 0 || unit === product.unit) return amount;
  return (unit === 'kg' && product.unit === 'g') || (unit === 'l' && product.unit === 'ml') ? amount * 1000 : null;
}

const stockChange = defineChange<HomeItemDTO[], StockChange>({
  name: 'home.stock',
  queryKey: keys.home,
  changes: () => ['home'],
  send: act,
  apply: applyStockChange,
  nameOf: (items, { product_id, product }) => (product ?? items?.find((item) => item.product.id === product_id)?.product)?.name,
});

/** Works without a connection. */
function useStockChange() {
  const client = useQueryClient();
  const change = useChange(stockChange);
  return (product_id: number, step: StockStep) => {
    const known = readWithChanges<HomeItemDTO[]>(client, keys.home)?.find((item) => item.product.id === product_id)?.product;
    const product = known ?? client.getQueryData<ProductDTO[]>(keys.products)?.find(({ id }) => id === product_id);
    change({ product_id, product: product && pick(product, ['id', 'name', 'aisle', 'unit', 'remind', 'shows_at_home', 'pack_size']), ...step, ...newAction() });
  };
}

/** Sets the amount; 0 is "Nie ma". */
export const useSetStock = () => {
  const change = useStockChange();
  return (product_id: number, correction: Correction) => change(product_id, { kind: 'set', ...correction });
};

/** Nothing in the freezer runs out of time, so there is nothing that "Jest w domu" could start again. */
export const isOnlyFrozen = (item: HomeItemDTO | undefined) => !!item && item.fresh === 0 && item.frozen !== 0;

/** "Jest w domu": it is there and its time starts again. For the server it is about the fresh part, which it would make up. */
export const useConfirmStock = () => {
  const client = useQueryClient();
  const change = useStockChange();
  return (product_id: number, since?: string) => {
    if (isOnlyFrozen(readWithChanges<HomeItemDTO[]>(client, keys.home)?.find(({ product }) => product.id === product_id))) return;
    change(product_id, { kind: 'have', since });
  };
};

/** Unknown plus known is known, as on the server. */
const joined = (to: number | null, from: number | null) => (from === null ? null : (to ?? 0) + from);

/** Into the freezer or out of it; without an amount, everything. The amount is in the unit of the product. */
export const useMoveStock = () => {
  const client = useQueryClient();
  const change = useStockChange();
  return (product_id: number, { frozen, amount }: { frozen: boolean; amount?: number }) => {
    const item = readWithChanges<HomeItemDTO[]>(client, keys.home)?.find(({ product }) => product.id === product_id);
    if (!item) return;
    const [from, to] = frozen ? [item.fresh, item.frozen] : [item.frozen, item.fresh];
    const moved = amount === undefined ? from : Math.min(from ?? amount, amount);
    const rest = amount === undefined ? 0 : from === null ? null : from - moved!;
    const arrived = joined(to, moved);
    const left = frozen ? { fresh: rest, frozen: arrived } : { fresh: arrived, frozen: rest };
    change(product_id, { kind: 'move', frozen, left, ...(amount !== undefined && { amount, unit: item.product.unit }) });
  };
};

const undoOrRedo = ({ id, undone }: { id: number; undone: boolean }) => api.put<MovementDTO>(`/movements/${id}/undone`, { undone });

/**
 * For something that was not bought, e.g. apples from parents. One touch can take a few of these, one after another, so
 * they only send. `refresh` comes once, at the end, also when one of them has failed.
 */
export function useStockAdding() {
  const client = useQueryClient();
  return {
    create: (option: Pick<ProductOption, 'name' | 'aisle'>) => createProduct(client, option),
    setUnit: (id: number, unit: BaseUnit) => updateProduct(client, { id, unit }),
    /** Without an amount it is "some". `replaces` is an entry that it takes the place of. Sent again after a lost answer, it stays one entry. */
    add: ({ product_id, ...added }: { product_id: number; replaces?: number } & Partial<Correction>) =>
      createOnce<MovementDTO>(`/home/${product_id}/actions`, { kind: 'added', ...added }, { at: new Date().toISOString() }),
    undo: (id: number) => undoOrRedo({ id, undone: true }),
    refresh: (isNew: boolean) => void refresh(client, isNew ? 'products' : 'home'),
  };
}

/** The history of a product without undone entries, the newest first. */
export const useMovements = (productId: number) =>
  useQuery({
    queryKey: keys.movements(productId),
    queryFn: () => api.get<MovementDTO[]>(`/products/${productId}/movements`),
    staleTime: Infinity,
  });

/** Undoes an entry of the history or, with `undone: false`, brings it back. A purchase also unticks its row on the list. */
export const useUndoMovement = () => {
  const client = useQueryClient();
  return useMutation({ mutationFn: undoOrRedo, onSuccess: () => refreshFirst(client, 'purchases') });
};
