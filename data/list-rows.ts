import { unique } from 'remeda';
import type { ListItemDTO, Quantity } from '@/data/list';
import type { ProductOption } from '@/data/products';
import { nameKey } from '@/utils/name-key';

export const nameOf = ({ label, product }: Pick<ListItemDTO, 'label' | 'product'>) => (label ?? product.name).trim();

export const findRow = (rows: ListItemDTO[], id: string) =>
  rows.find((row) => row.id === id || row.joined_ids?.includes(id));

export const findOpenRow = (rows: ListItemDTO[], product: ProductOption) =>
  rows.find((row) => !row.checked_at && isSameProduct(row.product, product));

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

export type CheckRow = { id: string; checked: boolean; at: string };

export function checkRow(rows: ListItemDTO[], { id, checked, at }: CheckRow) {
  const row = findRow(rows, id);
  if (!row || !!row.checked_at === checked) return rows;
  return checked ? change(rows, id, () => ({ ...row, checked_at: at })) : open(rows, { ...row, checked_at: null });
}

export const deleteRow = (rows: ListItemDTO[], { id }: { id: string }) => {
  const deleted = findRow(rows, id);
  return rows.filter((row) => row !== deleted);
};

export const clearBought = (rows: ListItemDTO[], { at }: { at: string }) =>
  rows.filter(({ checked_at }) => !checked_at || new Date(checked_at) > new Date(at));

export type RestoreRow = { id: string; row: ListItemDTO };

export const restoreRow = (rows: ListItemDTO[], { id, row }: RestoreRow) => (findRow(rows, id) ? rows : open(rows, row));

export type TakeBack = { id: string; previous?: Quantity };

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

const inProductUnit = ({ unit, product }: Pick<ListItemDTO, 'unit' | 'product'>, value: number | null) => (unit === product.unit ? value : null);

const packOf = (row: Pick<ListItemDTO, 'unit' | 'product' | 'pack_size'>) =>
  row.pack_size ? inProductUnit(row, row.pack_size) : row.product.pack_size;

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

const isPiece = ({ product, amount, from_menu }: ListItemDTO) => product.unit === 'szt.' && amount === null && !from_menu;
