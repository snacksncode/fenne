import { focusManager, queryOptions, useQuery, useQueryClient } from '@tanstack/react-query';
import { atom, getDefaultStore, useAtomValue } from 'jotai';
import { nanoid } from 'nanoid/non-secure';
import { useEffect, useSyncExternalStore } from 'react';
import { keys, type Resource } from '@/data/keys';
import {
  addRow, checkRow, clearBought, deleteRow, findOpenRow, findRow, nameOf, restoreRow, setPack, setQuantity, takeBack, withAnswer,
  type AddRow, type Bought, type CheckRow, type RestoreRow, type SetPack, type TakeBack,
} from '@/data/list-rows';
import type { MealDTO } from '@/data/meals';
import type { BaseUnit, ProductOption } from '@/data/products';
import { api, apiFor, type Api } from '@/lib/api';
import { defineChange, readWithChanges, useChange, useQueryWithChanges } from '@/lib/changes';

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

export const listQuery = queryOptions({
  queryKey: keys.list,
  queryFn: async ({ client, signal }) => {
    const rows = await api.get<ListItemDTO[]>('/list_items', signal);
    // Only this phone knows which ids it has sent.
    const previous = new Map(client.getQueryData<ListItemDTO[]>(keys.list)?.map((row) => [row.id, row.joined_ids]));
    return rows.map((row) => (previous.get(row.id) ? { ...row, joined_ids: previous.get(row.id) } : row));
  },
  staleTime: Infinity,
});

/** Rows to buy and those bought today, together with changes that wait for a connection. */
export const useList = () => useQueryWithChanges(listQuery);

const nameOfRow = (rows: ListItemDTO[] = [], { id }: { id: string }) => {
  const row = findRow(rows, id);
  return row && nameOf(row);
};

/**
 * The server answers with the row that now stands for the sent id, which can be somebody else's row of the same product.
 * It goes to the cache at once, so that the next waiting changes find it by the id they were made with.
 */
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
  // A name that is not known yet makes a product or brings one back, which recipes can also have.
  changes: ({ product }) => (product.id === null ? ['list', 'products'] : ['added']),
  request: ({ product, quantity, ...row }, api) =>
    api.post('/list_items', { ...row, ...quantity, ...(product.id === null ? { name: product.name } : { product_id: product.id }) }),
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
  request: ({ id, bought, ...check }, api) => api.put(`/list_items/${id}/check`, { ...check, ...bought }),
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

/** Waits its turn like the others, so that it also hides what was ticked just before it. */
const clearChange = defineChange<ListItemDTO[], { at: string }>({
  name: 'list.clear',
  queryKey: keys.list,
  changes: () => ['list'],
  send: (variables, householdId) => apiFor(householdId).post('/list_items/clear', variables),
  apply: clearBought,
  nameOf: () => undefined,
});

// All changes below also work without a connection.

type Addition = { undo: () => void; /** Adds this much instead. */ change: (quantity: Quantity) => Addition };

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

/**
 * Writes a product from the search on the list. Without a quantity it is one more pack or piece. The answer has the row
 * as it is now. `undo` and `change` are only about this addition, so what the other person does with the row stays.
 */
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

/** For a touch in a row of something else, which does not have to follow the list. */
export const useIsOnList = () => {
  const client = useQueryClient();
  return (product: ProductOption) => !!findOpenRow(readWithChanges<ListItemDTO[]>(client, keys.list) ?? [], product);
};

/** Whether nothing else is left to buy, for the moment when it is touched. */
export const useIsLastToBuy = () => {
  const client = useQueryClient();
  return (id: string) => (readWithChanges<ListItemDTO[]>(client, keys.list) ?? []).every((row) => row.id === id || !!row.checked_at);
};

/** How much to buy only this time. The product stays as it was. Also corrects something already ticked. */
export const useSetListQuantity = () => {
  const change = useChange(quantityChange);
  return (id: string, quantity: Quantity) => change({ id, quantity, at: new Date().toISOString() });
};

const store = getDefaultStore();
const lastCheckedAtom = atom('');
/** What was ticked last on this phone, wherever that was done. Its pack can be asked about. */
export const useLastChecked = () => useAtomValue(lastCheckedAtom, { store });

/**
 * Ticking is buying the whole row, whatever it holds once the tick gets to the server. `bought` says how much, in the
 * row's packs or unit, when somebody took only a part; the rest stays.
 */
export const useCheck = () => {
  const change = useChange(checkChange);
  return (id: string, bought?: Bought) => {
    store.set(lastCheckedAtom, id);
    change({ id, checked: true, at: new Date().toISOString(), ...(bought && { bought, rest_id: nanoid() }) });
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

/** Brings back a deleted row with everything that the server remembers about it, e.g. what the meals need. */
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

/** Hides what was bought. */
export const useClearBought = () => {
  const change = useChange(clearChange);
  return () => change({ at: new Date().toISOString() });
};

const whatCouldBeAdded = (rows: ListItemDTO[]) =>
  JSON.stringify(rows.map(({ id, amount, packs, needed_amount }) => [id, amount, packs, needed_amount]));

/** Tells the server that this person sees the list, so that they get no notification about it. For the list's screen. */
export function useListSeen(isOpen: boolean) {
  // Only what somebody else could have added. This person's own ticks tell the server nothing.
  const { data: seen } = useQuery({ ...listQuery, select: whatCouldBeAdded });
  // A phone just locked still gets changes for a while, and nobody sees them until it is unlocked.
  const isAppOpen = useSyncExternalStore((onChange) => focusManager.subscribe(onChange), () => focusManager.isFocused());
  useEffect(() => {
    // Without a connection there is nothing to stop.
    if (isOpen && isAppOpen && seen !== undefined) api.put('/list_seen').catch(() => {});
  }, [isOpen, isAppOpen, seen]);
}
