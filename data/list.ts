import { focusManager, queryOptions, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { nanoid } from 'nanoid/non-secure';
import { useEffect, useSyncExternalStore } from 'react';
import { keys, refresh, type Resource } from '@/data/keys';
import {
  addRow, checkRow, deleteRow, findOpenRow, findRow, restoreRow, setPack, setQuantity, takeBack, withAnswer,
  type AddRow, type Bought, type CheckRow, type SetPack, type TakeBack,
} from '@/data/list-rows';
import type { MealDTO } from '@/data/meals';
import type { BaseUnit, ProductOption } from '@/data/products';
import { api, apiFor, type Api } from '@/lib/api';
import { defineChange, useChange, useQueryWithChanges } from '@/lib/changes';
import { queryClient } from '@/query-client';

export type ListItemDTO = {
  id: string;
  product: ProductOption;
  /** Another name the product was written with. */
  label: string | null;
  /** Buying a row from the Menu adds to what is at home. One written only by hand replaces it. */
  from_menu: boolean;
  from_hand: boolean;
  /** The unit of the amounts below. */
  unit: BaseUnit;
  /** How much to take from the shelf: `amount` or `packs`. Without both it is the name alone. */
  amount: number | null;
  packs: number | null;
  /** Of the packs in this row. Empty also when nobody knows it. */
  pack_size: number | null;
  /** "potrzeba ok. 240 g" */
  needed_amount: number | null;
  /** The same in measures that cannot be converted, e.g. { pęczek: 1 }. */
  loose: Record<string, number>;
  added_at: string;
  checked_at: string | null;
  /** Empty for somebody who has left the household, and until the server answers. */
  added_by: { id: number; name: string } | null;
  /** Whether to ask for the size of the pack once the row is ticked. */
  ask_pack: boolean;
  /** What all planned meals need and what is at home, in the product's unit. */
  needed: number;
  at_home: number | null;
  /** The nearest first. Only in rows from the Menu. */
  meals: MealDTO[];
  /** Added by the phone: ids of rows that became a part of this one. Waiting changes may still use them. */
  joined_ids?: string[];
};

export type ListUnit = 'g' | 'kg' | 'ml' | 'l' | 'szt.';

/** `packs: null` is the name alone. Packs without `pack_size` keep their size, and with null they get the usual one. */
export type Quantity =
  | { amount: number; unit: ListUnit }
  | { packs: number | null; pack_size?: number | null; unit?: ListUnit };

export const quantityOf = ({ amount, packs, pack_size, unit }: ListItemDTO): Quantity =>
  amount === null ? { packs, pack_size, unit } : { amount, unit };

const listQuery = queryOptions({
  queryKey: keys.list,
  queryFn: async ({ client }) => {
    const rows = await api.get<ListItemDTO[]>('/list_items');
    // Only this phone knows which ids it has sent.
    const previous = new Map(client.getQueryData<ListItemDTO[]>(keys.list)?.map((row) => [row.id, row.joined_ids]));
    return rows.map((row) => (previous.get(row.id) ? { ...row, joined_ids: previous.get(row.id) } : row));
  },
  staleTime: Infinity,
});

/** Rows to buy and those bought today, together with changes that wait for a connection. */
export const useList = () => useQueryWithChanges(listQuery);

/**
 * The server answers with the row that now stands for the sent id, which can be somebody else's row of the same product.
 * It goes to the cache at once, so that the next waiting changes find it by the id they were made with.
 */
const defineRowChange = <Variables extends { id: string }>({ name, changes, request, apply }: {
  name: string;
  changes: Resource[];
  request: (variables: Variables, api: Api) => Promise<ListItemDTO>;
  apply: (rows: ListItemDTO[], variables: Variables) => ListItemDTO[];
}) =>
  defineChange<ListItemDTO[], Variables>({
    name,
    queryKey: keys.list,
    changes,
    apply,
    send: async (variables, householdId) => {
      const answer = await request(variables, apiFor(householdId));
      queryClient.setQueryData<ListItemDTO[]>(keys.list, (rows) => rows && withAnswer(apply(rows, variables), variables.id, answer));
    },
  });

const addChange = defineRowChange<AddRow>({
  name: 'list.add',
  changes: ['list', 'products'],
  request: ({ product, quantity, ...row }, api) =>
    api.post('/list_items', { ...row, ...quantity, ...(product.id === null ? { name: product.name } : { product_id: product.id }) }),
  apply: addRow,
});

const quantityChange = defineRowChange<{ id: string; quantity: Quantity }>({
  name: 'list.quantity',
  changes: ['list', 'home'],
  request: ({ id, quantity }, api) => api.patch(`/list_items/${id}`, quantity),
  apply: setQuantity,
});

const checkChange = defineRowChange<CheckRow>({
  name: 'list.check',
  changes: ['purchases'],
  request: ({ id, bought, ...check }, api) => api.put(`/list_items/${id}/check`, { ...check, ...bought }),
  apply: checkRow,
});

const restoreChange = defineRowChange<{ id: string; row: ListItemDTO }>({
  name: 'list.restore',
  changes: ['list'],
  request: ({ id }, api) => api.post(`/list_items/${id}/restore`),
  apply: restoreRow,
});

const packChange = defineRowChange<SetPack>({
  name: 'list.pack',
  changes: ['products'],
  request: ({ id, ...answer }, api) => api.put(`/list_items/${id}/pack`, answer),
  apply: setPack,
});

const deleteChange = defineChange<ListItemDTO[], { id: string }>({
  name: 'list.delete',
  queryKey: keys.list,
  changes: ['list'],
  send: ({ id }, householdId) => apiFor(householdId).delete(`/list_items/${id}`),
  apply: deleteRow,
});

const takeBackChange = defineChange<ListItemDTO[], TakeBack>({
  name: 'list.take-back',
  queryKey: keys.list,
  changes: ['list'],
  send: ({ id }, householdId) => apiFor(householdId).delete(`/list_items/${id}/addition`),
  apply: takeBack,
});

// All changes below, except for clearing, also work without a connection.

/**
 * Writes a product from the search on the list. Without a quantity it is one more pack or piece. The answer has the row
 * as it is now and `undo`, which takes back only this addition.
 */
export const useAddToList = () => {
  const { data: rows = [] } = useList();
  const add = useChange(addChange);
  const takeBackAdded = useChange(takeBackChange);
  return (product: ProductOption, quantity?: Quantity) => {
    const added = { id: nanoid(), product, quantity, at: new Date().toISOString() };
    const previous = findOpenRow(rows, product);
    add(added);
    return {
      row: findRow(addRow(rows, added), added.id)!,
      undo: () => takeBackAdded({ id: added.id, previous: previous && quantityOf(previous) }),
    };
  };
};

/** How much to buy only this time. The product stays as it was. Also corrects something already ticked. */
export const useSetListQuantity = () => {
  const change = useChange(quantityChange);
  return (id: string, quantity: Quantity) => change({ id, quantity });
};

/** Ticking is buying. `bought` says how much, in the row's packs or unit, when it is not everything; the rest stays. */
export const useCheck = () => {
  const change = useChange(checkChange);
  return (id: string, bought?: Bought) =>
    change({ id, checked: true, at: new Date().toISOString(), ...(bought && { bought, rest_id: nanoid() }) });
};

export const useUncheck = () => {
  const change = useChange(checkChange);
  return (id: string) => change({ id, checked: false, at: new Date().toISOString() });
};

export const useRemoveFromList = () => {
  const change = useChange(deleteChange);
  return (id: string) => change({ id });
};

/** Takes back removing. It needs the whole row, to show it without a connection. */
export const useRestoreToList = () => {
  const change = useChange(restoreChange);
  return (row: ListItemDTO) => change({ id: row.id, row });
};

/** The answer to "how big is the pack?", in the product's unit. */
export const useAnswerPackSize = () => {
  const change = useChange(packChange);
  return (id: string, pack_size: number) => change({ id, pack_size });
};

/** "Nie pytaj" about the pack of this product. */
export const useStopAskingForPack = () => {
  const change = useChange(packChange);
  return (id: string) => change({ id, ask_pack: false });
};

const useListMutation = <Variables, Result>(mutationFn: (variables: Variables) => Promise<Result>) => {
  const client = useQueryClient();
  return useMutation({ mutationFn, onSuccess: () => refresh(client, 'list') });
};

/** Hides what was bought. Gives the ids for `useUndoClearBought`. */
export const useClearBought = () => useListMutation<void, string[]>(() => api.post('/list_items/clear'));

export const useUndoClearBought = () =>
  useListMutation((ids: string[]) => Promise.all(ids.map((id) => api.post(`/list_items/${id}/restore`))));

/** Tells the server that this person sees the list, so that they get no notification about it. For the list's screen. */
export function useListSeen(isOpen: boolean) {
  const { data } = useQuery(listQuery);
  // A phone just locked still gets changes for a while, and nobody sees them until it is unlocked.
  const isAppOpen = useSyncExternalStore((onChange) => focusManager.subscribe(onChange), () => focusManager.isFocused());
  useEffect(() => {
    // Without a connection there is nothing to stop.
    if (isOpen && isAppOpen && data) api.put('/list_seen').catch(() => {});
  }, [isOpen, isAppOpen, data]);
}
