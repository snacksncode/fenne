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
  fresh: number | null;
  frozen: number | null;
  since: string | null;
  expires_on: string | null;
  last_bought_on: string | null;
  meals: MealDTO[];
};

export type MovementDTO = {
  id: number;
  request_id: string | null;
  kind: 'purchase' | 'added' | 'set' | 'have' | 'move' | 'cook' | 'expire';
  amount: number | null;
  unit: string | null;
  occurred_at: string;
  since: string | null;
  by_hand: boolean;
  frozen: boolean;
  undone: boolean;
  label: string | null;
  user: { id: number; name: string } | null;
  meal: MealDTO | null;
};

type StockAction = { request_id: string; at: string };
type Correction = { amount: number; unit: ListUnit; frozen?: boolean; since?: string };
type StockChange = { product_id: number; product?: HomeItemDTO['product'] } & StockAction & StockStep;
type StockStep =
  | ({ kind: 'set' } & Correction)
  | { kind: 'have'; since?: string }
  | { kind: 'move'; frozen: boolean; amount?: number; unit?: ListUnit; left: Stock };
export type Stock = Pick<HomeItemDTO, 'fresh' | 'frozen'>;

const newAction = (): StockAction => ({ request_id: nanoid(), at: new Date().toISOString() });

const act = ({ product_id, ...change }: StockChange, householdId?: number) =>
  apiFor(householdId).post<MovementDTO>(`/home/${product_id}/actions`, omit(change, ['product', 'left']));

export const homeQuery = queryOptions({
  queryKey: keys.home,
  queryFn: ({ signal }) => api.get<HomeItemDTO[]>('/home', signal),
  staleTime: Infinity,
});

export const useHome = () => useQueryWithChanges(homeQuery);
export const useShownHome = () => useQueryWithChanges(homeQuery, onlyShown);
const onlyShown = (items: HomeItemDTO[]) => items.filter(({ product }) => product.shows_at_home);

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

function useStockChange() {
  const client = useQueryClient();
  const change = useChange(stockChange);
  return (product_id: number, step: StockStep) => {
    const known = readWithChanges<HomeItemDTO[]>(client, keys.home)?.find((item) => item.product.id === product_id)?.product;
    const product = known ?? client.getQueryData<ProductDTO[]>(keys.products)?.find(({ id }) => id === product_id);
    change({ product_id, product: product && pick(product, ['id', 'name', 'aisle', 'unit', 'remind', 'shows_at_home', 'pack_size']), ...step, ...newAction() });
  };
}

export const useSetStock = () => {
  const change = useStockChange();
  return (product_id: number, correction: Correction) => change(product_id, { kind: 'set', ...correction });
};

export const isOnlyFrozen = (item: HomeItemDTO | undefined) => !!item && item.fresh === 0 && item.frozen !== 0;

export const useConfirmStock = () => {
  const client = useQueryClient();
  const change = useStockChange();
  return (product_id: number, since?: string) => {
    if (isOnlyFrozen(readWithChanges<HomeItemDTO[]>(client, keys.home)?.find(({ product }) => product.id === product_id))) return;
    change(product_id, { kind: 'have', since });
  };
};

const joined = (to: number | null, from: number | null) => (from === null ? null : (to ?? 0) + from);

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

export function useStockAdding() {
  const client = useQueryClient();
  return {
    create: (option: Pick<ProductOption, 'name' | 'aisle'>) => createProduct(client, option),
    setUnit: (id: number, unit: BaseUnit) => updateProduct(client, { id, unit }),
    add: ({ product_id, ...added }: { product_id: number; replaces?: number } & Partial<Correction>) =>
      createOnce<MovementDTO>(`/home/${product_id}/actions`, { kind: 'added', ...added }, { at: new Date().toISOString() }),
    undo: (id: number) => undoOrRedo({ id, undone: true }),
    refresh: (isNew: boolean) => void refresh(client, isNew ? 'products' : 'home'),
  };
}

export const useMovements = (productId: number) =>
  useQuery({
    queryKey: keys.movements(productId),
    queryFn: () => api.get<MovementDTO[]>(`/products/${productId}/movements`),
    staleTime: Infinity,
  });

export const useUndoMovement = () => {
  const client = useQueryClient();
  return useMutation({ mutationFn: undoOrRedo, onSuccess: () => refreshFirst(client, 'purchases') });
};
