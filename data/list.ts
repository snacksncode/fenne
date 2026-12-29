import { focusManager, queryOptions, useQuery, useQueryClient } from '@tanstack/react-query';
import { atom, getDefaultStore, useAtomValue } from 'jotai';
import { nanoid } from 'nanoid/non-secure';
import { pick } from 'remeda';
import { useEffect, useSyncExternalStore } from 'react';
import { keys, type Resource } from '@/data/keys';
import {
  addRow, checkRow, clearBought, deleteRow, findOpenRow, findRow, nameOf, restoreRow, setPack, setQuantity, takeBack, withAnswer,
  type AddRow, type CheckRow, type RestoreRow, type SetPack, type TakeBack,
} from '@/data/list-rows';
import type { MealDTO } from '@/data/meals';
import type { BaseUnit, ProductOption } from '@/data/products';
import { api, apiFor, type Api } from '@/lib/api';
import { defineChange, readWithChanges, useChange, useQueryWithChanges } from '@/lib/changes';

export type ListItemDTO = {
  id: string;
  product: ProductOption;
  label: string | null;
  from_menu: boolean;
  from_hand: boolean;
  unit: BaseUnit;
  amount: number | null;
  packs: number | null;
  pack_size: number | null;
  needed_amount: number | null;
  loose: Record<string, number>;
  added_at: string;
  checked_at: string | null;
  added_by: { id: number; name: string } | null;
  ask_pack: boolean;
  needed: number;
  at_home: number | null;
  meals: MealDTO[];
  joined_ids?: string[];
};

export type ListUnit = 'g' | 'kg' | 'ml' | 'l' | 'szt.';

export type Quantity =
  | { amount: number; unit: ListUnit }
  | { packs: number | null; pack_size?: number | null; unit?: ListUnit };

export const quantityOf = ({ amount, packs, pack_size, unit }: ListItemDTO): Quantity =>
  amount === null ? { packs, pack_size, unit } : { amount, unit };

export const listQuery = queryOptions({
  queryKey: keys.list,
  queryFn: async ({ client, signal }) => {
    const rows = await api.get<ListItemDTO[]>('/list_items', signal);
    const previous = new Map(client.getQueryData<ListItemDTO[]>(keys.list)?.map((row) => [row.id, row.joined_ids]));
    return rows.map((row) => (previous.get(row.id) ? { ...row, joined_ids: previous.get(row.id) } : row));
  },
  staleTime: Infinity,
});

export const useList = () => useQueryWithChanges(listQuery);

const nameOfRow = (rows: ListItemDTO[] = [], { id }: { id: string }) => {
  const row = findRow(rows, id);
  return row && nameOf(row);
};

const defineRowChange = <Variables extends { id: string }>({ name, changes, request, apply, nameOf = nameOfRow }: {
  name: string;
  changes: (variables: Variables) => Resource[];
  request: (variables: Variables, api: Api) => Promise<ListItemDTO>;
  apply: (rows: ListItemDTO[], variables: Variables) => ListItemDTO[];
  nameOf?: (rows: ListItemDTO[] | undefined, variables: Variables) => string | undefined;
}) =>
  defineChange<ListItemDTO[], Variables, ListItemDTO>({
    name,
    queryKey: keys.list,
    changes,
    apply,
    nameOf,
    send: (variables, householdId) => request(variables, apiFor(householdId)),
    keep: (rows, variables, answer) => withAnswer(apply(rows, variables), variables.id, answer),
  });

const addChange = defineRowChange<AddRow>({
  name: 'list.add',
  changes: ({ product }) => (product.id === null ? ['list', 'products'] : ['added']),
  request: ({ product, quantity, ...row }, api) =>
    api.post('/list_items', { ...row, ...quantity, ...(product.id === null ? pick(product, ['name', 'aisle']) : { product_id: product.id }) }),
  apply: addRow,
  nameOf: (_rows, { product }) => product.name,
});

const quantityChange = defineRowChange<{ id: string; quantity: Quantity; at: string }>({
  name: 'list.quantity',
  changes: () => ['list', 'home'],
  request: ({ id, quantity, at }, api) => api.patch(`/list_items/${id}`, { ...quantity, at }),
  apply: setQuantity,
});

const checkChange = defineRowChange<CheckRow>({
  name: 'list.check',
  changes: () => ['purchases'],
  request: ({ id, ...check }, api) => api.put(`/list_items/${id}/check`, check),
  apply: checkRow,
});

const packChange = defineRowChange<SetPack>({
  name: 'list.pack',
  changes: () => ['products'],
  request: ({ id, ...answer }, api) => api.put(`/list_items/${id}/pack`, answer),
  apply: setPack,
});

const deleteChange = defineChange<ListItemDTO[], { id: string }>({
  name: 'list.delete',
  queryKey: keys.list,
  changes: () => ['list'],
  send: ({ id }, householdId) => apiFor(householdId).delete(`/list_items/${id}`),
  apply: deleteRow,
  nameOf: nameOfRow,
});

const restoreChange = defineRowChange<RestoreRow>({
  name: 'list.restore',
  changes: () => ['list'],
  request: ({ id }, api) => api.post(`/list_items/${id}/restore`),
  apply: restoreRow,
  nameOf: (_rows, { row }) => nameOf(row),
});

const takeBackChange = defineChange<ListItemDTO[], TakeBack>({
  name: 'list.take-back',
  queryKey: keys.list,
  changes: () => ['list'],
  send: ({ id }, householdId) => apiFor(householdId).delete(`/list_items/${id}/addition`),
  apply: takeBack,
  nameOf: nameOfRow,
});

const clearChange = defineChange<ListItemDTO[], { at: string }>({
  name: 'list.clear',
  queryKey: keys.list,
  changes: () => ['list'],
  send: (variables, householdId) => apiFor(householdId).post('/list_items/clear', variables),
  apply: clearBought,
  nameOf: () => undefined,
});

type Addition = { undo: () => void; change: (quantity: Quantity) => Addition };

function addition(added: AddRow, add: (added: AddRow) => void, undo: (id: string) => void): Addition {
  add(added);
  return {
    undo: () => undo(added.id),
    change: (quantity) => {
      undo(added.id);
      return addition({ ...added, id: nanoid(), quantity, at: new Date().toISOString() }, add, undo);
    },
  };
}

export const useAddToList = () => {
  const client = useQueryClient();
  const add = useChange(addChange);
  const takeBackAdded = useChange(takeBackChange);
  return (product: ProductOption, quantity?: Quantity) => {
    const rows = readWithChanges<ListItemDTO[]>(client, keys.list) ?? [];
    const previous = findOpenRow(rows, product);
    const added = { id: nanoid(), product, quantity, at: new Date().toISOString() };
    const undo = (id: string) => takeBackAdded({ id, previous: previous && quantityOf(previous) });
    return { row: findRow(addRow(rows, added), added.id)!, ...addition(added, add, undo) };
  };
};

export const useIsOnList = () => {
  const client = useQueryClient();
  return (product: ProductOption) => !!findOpenRow(readWithChanges<ListItemDTO[]>(client, keys.list) ?? [], product);
};

export const useIsLastToBuy = () => {
  const client = useQueryClient();
  return (id: string) => (readWithChanges<ListItemDTO[]>(client, keys.list) ?? []).every((row) => row.id === id || !!row.checked_at);
};

export const useSetListQuantity = () => {
  const change = useChange(quantityChange);
  return (id: string, quantity: Quantity) => change({ id, quantity, at: new Date().toISOString() });
};

const store = getDefaultStore();
const lastCheckedAtom = atom('');
export const useLastChecked = () => useAtomValue(lastCheckedAtom, { store });

export const useCheck = () => {
  const change = useChange(checkChange);
  return (id: string) => {
    store.set(lastCheckedAtom, id);
    change({ id, checked: true, at: new Date().toISOString() });
  };
};

export const useUncheck = () => {
  const change = useChange(checkChange);
  return (id: string) => {
    store.set(lastCheckedAtom, '');
    change({ id, checked: false, at: new Date().toISOString() });
  };
};

export const useRemoveFromList = () => {
  const change = useChange(deleteChange);
  return (id: string) => change({ id });
};

export const useRestoreToList = () => {
  const change = useChange(restoreChange);
  return (row: ListItemDTO) => change({ id: row.id, row });
};

export const useAnswerPackSize = () => {
  const change = useChange(packChange);
  return (id: string, pack_size: number) => change({ id, pack_size });
};

export const useStopAskingForPack = () => {
  const change = useChange(packChange);
  return (id: string) => change({ id, ask_pack: false });
};

export const useClearBought = () => {
  const change = useChange(clearChange);
  return () => change({ at: new Date().toISOString() });
};

const whatCouldBeAdded = (rows: ListItemDTO[]) =>
  JSON.stringify(rows.map(({ id, amount, packs, needed_amount }) => [id, amount, packs, needed_amount]));

export function useListSeen(isOpen: boolean) {
  const { data: seen } = useQuery({ ...listQuery, select: whatCouldBeAdded });
  const isAppOpen = useSyncExternalStore((onChange) => focusManager.subscribe(onChange), () => focusManager.isFocused());
  useEffect(() => {
    if (isOpen && isAppOpen && seen !== undefined) api.put('/list_seen').catch(() => {});
  }, [isOpen, isAppOpen, seen]);
}
