import { unique } from 'remeda';
import type { ListItemDTO, Quantity } from '@/data/list';
import type { ProductOption } from '@/data/products';
import { nameKey } from '@/utils/name-key';

/**
 * What the list looks like before the server answers. The arithmetic is that of the server's ShoppingMath, except for
 * conversions between measures, which only the server knows. Its answer always replaces what was counted here.
 */

/** What somebody wrote or the name in the person's language. Older names can have spaces around them. */
export const nameOf = ({ label, product }: Pick<ListItemDTO, 'label' | 'product'>) => (label ?? product.name).trim();

/** A row also answers to the ids of those that became a part of it. */
export const findRow = (rows: ListItemDTO[], id: string) =>
  rows.find((row) => row.id === id || row.joined_ids?.includes(id));

/** A product has at most one row that is still to buy. */
export const findOpenRow = (rows: ListItemDTO[], product: ProductOption) =>
  rows.find((row) => !row.checked_at && isSameProduct(row.product, product));

/** Meals still ahead, the nearest first and each only once. */
export const mealsAhead = ({ meals }: Pick<ListItemDTO, 'meals'>, today: string) =>
  meals.filter(
    ({ name, date }, index) => date >= today && meals.findIndex((meal) => meal.name === name && meal.date === date) === index
  );

export type AddRow = { id: string; product: ProductOption; at: string; quantity?: Quantity };

export function addRow(rows: ListItemDTO[], { id, product, at, quantity }: AddRow) {
  if (findRow(rows, id)) return rows;
  const row: ListItemDTO = {
    id, product, label: null, from_menu: false, from_hand: true, unit: product.unit, amount: null, packs: null,
    pack_size: null, needed_amount: null, loose: {}, added_at: at, checked_at: null, added_by: null, ask_pack: false,
    needed: 0, at_home: null, meals: [],
  };
  return open(rows, quantity ? withQuantity(row, quantity) : row);
}

export const setQuantity = (rows: ListItemDTO[], { id, quantity }: { id: string; quantity: Quantity }) =>
  change(rows, id, (row) => withQuantity(row, quantity));

export type Bought = { amount: number } | { packs: number };
/** With `bought` smaller than the row, the rest stays on the list as `rest_id`. */
export type CheckRow = { id: string; checked: boolean; at: string; bought?: Bought; rest_id?: string };

export function checkRow(rows: ListItemDTO[], { id, checked, at, bought, rest_id }: CheckRow) {
  const row = findRow(rows, id);
  if (!row || !!row.checked_at === checked) return rows;
  if (!checked) return open(rows, { ...row, checked_at: null });
  if (!bought) return change(rows, id, () => ({ ...row, checked_at: at }));

  const taken = withQuantity(row, 'packs' in bought ? bought : { ...bought, unit: row.unit });
  const rest = restOf(row, taken);
  if (rest?.needed_amount) taken.needed_amount = row.needed_amount! - rest.needed_amount;
  const ticked = change(rows, id, () => ({ ...taken, checked_at: at }));
  return rest && rest_id ? open(ticked, { ...rest, id: rest_id }) : ticked;
}

export const deleteRow = (rows: ListItemDTO[], { id }: { id: string }) => {
  const deleted = findRow(rows, id);
  return rows.filter((row) => row !== deleted);
};

/** Rows without those bought until `at`. */
export const clearBought = (rows: ListItemDTO[], { at }: { at: string }) =>
  rows.filter(({ checked_at }) => !checked_at || new Date(checked_at) > new Date(at));

export type RestoreRow = { id: string; row: ListItemDTO };

/** Brings back a row that was deleted here. */
export const restoreRow = (rows: ListItemDTO[], { id, row }: RestoreRow) => (findRow(rows, id) ? rows : open(rows, row));

/** `previous` is what the row had before the addition, when it was already on this phone. */
export type TakeBack = { id: string; previous?: Quantity };

/** Only the server knows what is left of a row that turned out to be somebody else's, so it stays as it is until then. */
export function takeBack(rows: ListItemDTO[], { id, previous }: TakeBack) {
  const row = findRow(rows, id);
  if (!row || row.checked_at) return rows;
  if (previous) return setQuantity(rows, { id, quantity: previous });
  return row.id === id ? deleteRow(rows, { id }) : rows;
}

export type SetPack = { id: string } & ({ pack_size: number } | { ask_pack: false });

export function setPack(rows: ListItemDTO[], { id, ...answer }: SetPack) {
  const answered = findRow(rows, id);
  if (!answered) return rows;

  return rows.map((row) => {
    if (!isSameProduct(row.product, answered.product)) return row;
    if (!('pack_size' in answer)) return { ...row, ask_pack: false };

    const { pack_size } = answer;
    const product = { ...row.product, pack_size };
    if (row !== answered || row.pack_size) return { ...row, product, ask_pack: false };

    const home = listedAmount(row) ?? (row.from_menu ? 0 : row.needed);
    const packs = row.packs ?? Math.max(Math.ceil(home / pack_size), 1);
    return { ...row, product, ask_pack: false, unit: product.unit, amount: null, packs, pack_size };
  });
}

/** Puts the server's row in the place of what the phone had. `id` is the one that was sent. */
export function withAnswer(rows: ListItemDTO[], id: string, answer: ListItemDTO) {
  const sent = findRow(rows, id);
  const replaced = rows.filter((row) => row === sent || row.id === answer.id);
  const joined = unique([id, ...replaced.flatMap((row) => [row.id, ...(row.joined_ids ?? [])])]);
  const joined_ids = joined.filter((joinedId) => joinedId !== answer.id);
  const row = joined_ids.length ? { ...answer, joined_ids } : answer;
  if (!replaced.length) return insert(rows, row);
  return rows.flatMap((current) => (current === replaced[0] ? row : replaced.includes(current) ? [] : current));
}

export const isSameProduct = (one: ProductOption, other: ProductOption) =>
  one.id !== null && other.id !== null ? one.id === other.id : nameKey(one.name) === nameKey(other.name);

const change = (rows: ListItemDTO[], id: string, next: (row: ListItemDTO) => ListItemDTO) => {
  const changed = findRow(rows, id);
  return rows.map((row) => (row === changed ? next(row) : row));
};

function insert(rows: ListItemDTO[], row: ListItemDTO) {
  const later = rows.findIndex(({ added_at }) => added_at > row.added_at);
  return later < 0 ? [...rows, row] : [...rows.slice(0, later), row, ...rows.slice(later)];
}

/** Puts a new or unticked row on the list, or adds it to the open row of the same product. */
function open(rows: ListItemDTO[], row: ListItemDTO) {
  const others = rows.filter(({ id }) => id !== row.id);
  const shared = findOpenRow(others, row.product);
  if (shared) return others.map((other) => (other === shared ? join(shared, row) : other));
  return others.length < rows.length ? change(rows, row.id, () => row) : insert(rows, row);
}

function withQuantity(row: ListItemDTO, quantity: Quantity): ListItemDTO {
  if ('packs' in quantity && quantity.packs !== null && quantity.pack_size === undefined) {
    return { ...row, amount: null, packs: quantity.packs };
  }
  const written = quantity.unit ?? row.product.unit;
  const unit = written === 'kg' ? 'g' : written === 'l' ? 'ml' : written;
  const factor = unit === written ? 1 : 1000;
  const needed_amount = unit === row.unit ? row.needed_amount : null;
  if ('amount' in quantity) {
    return { ...row, unit, amount: quantity.amount * factor, packs: null, pack_size: null, needed_amount };
  }
  const { packs, pack_size } = quantity;
  return { ...row, unit, amount: null, packs, pack_size: pack_size ? pack_size * factor : null, needed_amount };
}

/** In the product's unit. Empty when it is unknown or only the server can convert it. */
const inProductUnit = ({ unit, product }: Pick<ListItemDTO, 'unit' | 'product'>, value: number | null) => (unit === product.unit ? value : null);

const packOf = (row: Pick<ListItemDTO, 'unit' | 'product' | 'pack_size'>) =>
  row.pack_size ? inProductUnit(row, row.pack_size) : row.product.pack_size;

/** Full packs of a row that was written from the Menu before anybody knew their size. Another size counts them anew. */
export function packsNeeded(row: Pick<ListItemDTO, 'unit' | 'product' | 'pack_size' | 'needed_amount'>) {
  const pack = packOf(row);
  const needed = inProductUnit(row, row.needed_amount);
  return pack && needed ? Math.ceil(needed / pack) : null;
}

export function listedAmount(row: ListItemDTO) {
  if (row.amount !== null) return inProductUnit(row, row.amount);
  const pack = packOf(row);
  const packs = row.packs ?? packsNeeded(row);
  if (packs && pack) return packs * pack;
  return row.from_menu ? inProductUnit(row, row.needed_amount) : pack;
}

// Amounts on the server have three decimal places.
const round = (amount: number) => Math.round(amount * 1000) / 1000;

function join(row: ListItemDTO, added: ListItemDTO): ListItemDTO {
  const { unit } = row.product;
  const both = [row, added];
  const sum = (value: (part: ListItemDTO) => number | null) => round(both.reduce((total, part) => total + (value(part) ?? 0), 0)) || null;
  const loose = { ...row.loose };
  for (const [measure, count] of Object.entries(added.loose)) loose[measure] = (loose[measure] ?? 0) + count;

  const pack = packOf(row);
  const areSamePacks = both.every(({ amount }) => amount === null) && pack === packOf(added) && (pack || unit !== 'szt.');
  const isOnlyNeeded = both.every(({ from_menu, packs }) => from_menu && packs === null);
  return {
    ...row,
    unit,
    from_menu: row.from_menu || added.from_menu,
    from_hand: row.from_hand || added.from_hand,
    needed_amount: sum((part) => inProductUnit(part, part.needed_amount)),
    loose,
    joined_ids: [...(row.joined_ids ?? []), added.id, ...(added.joined_ids ?? [])],
    ...(areSamePacks
      ? { amount: null, packs: isOnlyNeeded ? null : sum((part) => part.packs ?? packsNeeded(part) ?? 1), pack_size: pack }
      : { amount: sum((part) => listedAmount(part) ?? (isPiece(part) ? (part.packs ?? 1) : null)), packs: null, pack_size: null }),
  };
}

// Pieces without a pack are counted one by one.
const isPiece = ({ product, amount, from_menu }: ListItemDTO) => product.unit === 'szt.' && amount === null && !from_menu;

/** What stays on the list when only `taken` was bought, or null. */
function restOf(row: ListItemDTO, taken: ListItemDTO): ListItemDTO | null {
  const rest = { ...row, unit: row.product.unit, amount: null, pack_size: null, needed_amount: null, loose: {}, joined_ids: undefined };
  const whole = row.packs ?? packsNeeded(row);
  if (whole && taken.packs) {
    const packs = whole - taken.packs;
    if (packs <= 0) return null;
    const pack_size = packOf(row);
    const needed = pack_size ? null : inProductUnit(row, row.needed_amount);
    return { ...rest, packs, pack_size, needed_amount: needed && round((needed * packs) / whole) };
  }
  const amount = round((listedAmount(row) ?? 0) - (listedAmount(taken) ?? Infinity));
  return amount > 0 ? { ...rest, amount, packs: null } : null;
}
