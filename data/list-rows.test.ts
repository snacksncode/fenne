/// <reference types="jest" />
import type { ListItemDTO } from './list';
import { addRow, checkRow, deleteRow, findRow, listedAmount, restoreRow, setPack, setQuantity, takeBack, withAnswer } from './list-rows';

const milk = { id: 1, name: 'Mleko', aisle: 'nabial-i-jajka', unit: 'ml', pack_size: 1000 } as const;
const eggs = { id: 2, name: 'Jajka', aisle: 'nabial-i-jajka', unit: 'szt.', pack_size: null } as const;
const flour = { id: 3, name: 'Mąka', aisle: 'do-pieczenia', unit: 'g', pack_size: null } as const;
const at = '2026-12-04T17:00:00.000Z';

const row = (id: string, product: ListItemDTO['product'], values: Partial<ListItemDTO> = {}): ListItemDTO => ({
  id, product, label: null, from_menu: false, from_hand: true, unit: product.unit, amount: null, packs: null,
  pack_size: null, needed_amount: null, loose: {}, added_at: '2026-12-04T10:00:00.000Z', checked_at: null,
  added_by: null, ask_pack: false, needed: 0, at_home: null, meals: [], ...values,
});

/** Every change has to give the same result when the data already contains it. */
function twice<Variables>(apply: (rows: ListItemDTO[], variables: Variables) => ListItemDTO[], rows: ListItemDTO[], variables: Variables) {
  const once = apply(rows, variables);
  expect(apply(once, variables)).toEqual(once);
  return once;
}

describe('adding', () => {
  it('puts a new product at the end by its name alone', () => {
    const rows = twice(addRow, [row('a', milk)], { id: 'b', product: eggs, at });
    expect(rows.map(({ id }) => id)).toEqual(['a', 'b']);
    expect(rows[1]).toMatchObject({ amount: null, packs: null, from_hand: true, added_at: at });
  });

  it('adds to the row of the same product, which then also answers to the new id', () => {
    const rows = twice(addRow, [row('a', milk)], { id: 'b', product: milk, at, quantity: { packs: 2 } });
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({ id: 'a', packs: 3, pack_size: 1000 });
    expect(setQuantity(rows, { id: 'b', quantity: { packs: 5 } })[0]).toMatchObject({ id: 'a', packs: 5 });
  });

  it('counts pieces one by one and keeps what the meals need', () => {
    expect(addRow([row('a', eggs, { amount: 6 })], { id: 'b', product: eggs, at })[0]).toMatchObject({ amount: 7 });
    const planned = row('a', flour, { from_menu: true, from_hand: false, needed_amount: 240 });
    expect(addRow([planned], { id: 'b', product: flour, at, quantity: { amount: 1, unit: 'kg' } })[0]).toMatchObject({
      from_menu: true, from_hand: true, amount: 1240, packs: null, needed_amount: 240,
    });
  });

  it('knows a product without an id by its name', () => {
    const rows = addRow([], { id: 'a', product: { ...milk, id: null, name: 'mleko' }, at });
    expect(addRow(rows, { id: 'b', product: { ...milk, id: null, name: 'Mléko ' }, at })).toHaveLength(1);
  });

  it('does not add to something already bought', () => {
    expect(addRow([row('a', milk, { checked_at: at })], { id: 'b', product: milk, at })).toHaveLength(2);
  });
});

describe('the quantity', () => {
  it('is one value in grams, millilitres, pieces or packs', () => {
    const rows = [row('a', milk, { packs: 2, needed_amount: 500 })];
    expect(twice(setQuantity, rows, { id: 'a', quantity: { amount: 1.5, unit: 'l' } })[0]).toMatchObject({
      amount: 1500, unit: 'ml', packs: null, needed_amount: 500,
    });
    expect(setQuantity(rows, { id: 'a', quantity: { packs: null } })[0]).toMatchObject({ amount: null, packs: null });
  });

  it('keeps an unusual pack until it gets another one', () => {
    const rows = setQuantity([row('a', milk)], { id: 'a', quantity: { packs: 1, pack_size: 0.5, unit: 'l' } });
    expect(rows[0]).toMatchObject({ packs: 1, pack_size: 500 });
    expect(setQuantity(rows, { id: 'a', quantity: { packs: 3 } })[0]).toMatchObject({ packs: 3, pack_size: 500 });
    expect(setQuantity(rows, { id: 'a', quantity: { packs: 3, pack_size: null } })[0]).toMatchObject({ packs: 3, pack_size: null });
  });
});

describe('ticking', () => {
  it('buys the whole row and takes it back', () => {
    const rows = twice(checkRow, [row('a', milk)], { id: 'a', checked: true, at });
    expect(rows[0].checked_at).toBe(at);
    expect(twice(checkRow, rows, { id: 'a', checked: false, at })).toEqual([row('a', milk)]);
  });

  it('leaves the rest on the list under its own id, and joins both parts again', () => {
    const bought = { id: 'a', checked: true, at, bought: { packs: 2 }, rest_id: 'rest' } as const;
    const rows = twice(checkRow, [row('a', milk, { packs: 3 }), row('b', eggs)], bought);
    expect(rows.map(({ id }) => id)).toEqual(['a', 'b', 'rest']);
    expect(rows[0]).toMatchObject({ packs: 2, checked_at: at });
    expect(findRow(rows, 'rest')).toMatchObject({ packs: 1, checked_at: null, product: milk });

    const whole = checkRow(rows, { id: 'a', checked: false, at });
    expect(whole.map(({ id }) => id)).toEqual(['b', 'rest']);
    expect(findRow(whole, 'a')).toMatchObject({ id: 'rest', packs: 3 });
  });

  it('shares what the meals need between packs of an unknown size', () => {
    const rows = checkRow([row('a', flour, { from_menu: true, packs: 3, needed_amount: 300 })],
      { id: 'a', checked: true, at, bought: { packs: 1 }, rest_id: 'rest' });
    expect(rows).toMatchObject([{ packs: 1, needed_amount: 100 }, { packs: 2, needed_amount: 200 }]);
  });

  it('leaves nothing after buying everything or more', () => {
    const rows = [row('a', eggs, { amount: 3 })];
    expect(checkRow(rows, { id: 'a', checked: true, at, bought: { amount: 4 }, rest_id: 'rest' })).toMatchObject([{ amount: 4 }]);
    expect(checkRow(rows, { id: 'a', checked: true, at, bought: { amount: 2 }, rest_id: 'rest' })).toMatchObject([{ amount: 2 }, { amount: 1 }]);
  });
});

it('deletes a row', () => {
  const rows = [row('a', milk), row('b', eggs, { added_at: at })];
  const left = twice(deleteRow, rows, { id: 'a' });
  expect(left).toEqual([rows[1]]);
});

it('brings a deleted row back to its place as it was, or into the row that is there since then', () => {
  const planned = row('a', milk, { from_menu: true, packs: 2, needed_amount: 1500 });
  const last = row('b', eggs, { added_at: at });
  expect(twice(restoreRow, deleteRow([planned, last], { id: 'a' }), { id: 'a', row: planned })).toEqual([planned, last]);
  expect(twice(restoreRow, [row('c', milk, { packs: 1 })], { id: 'a', row: planned })).toMatchObject([{ id: 'c', packs: 3, from_menu: true }]);
});

it('fills the row up to full packs after the answer about their size', () => {
  const rows = [row('a', flour, { from_menu: true, needed_amount: 240, checked_at: at, ask_pack: true })];
  expect(twice(setPack, rows, { id: 'a', pack_size: 100 })[0]).toMatchObject({
    packs: 3, pack_size: 100, ask_pack: false, product: { pack_size: 100 },
  });
  expect(twice(setPack, rows, { id: 'a', ask_pack: false })[0]).toEqual({ ...rows[0], ask_pack: false });
});

describe('a size known only after the row was written from the Menu', () => {
  const written = (pack_size: number | null) => row('a', { ...flour, pack_size }, { from_menu: true, from_hand: false, needed_amount: 1200 });

  it('counts in full packs, anew for every size', () => {
    expect([null, 500, 1000].map((size) => listedAmount(written(size)))).toEqual([1200, 1500, 2000]);
    const hand = row('b', { ...flour, pack_size: 500 });
    expect(addRow([written(500)], { id: 'b', product: hand.product, at })[0]).toMatchObject({ packs: 4, pack_size: 500, needed_amount: 1200 });
  });

  it('leaves the rest in packs', () => {
    const rows = checkRow([written(500)], { id: 'a', checked: true, at, bought: { packs: 2 }, rest_id: 'rest' });
    expect(rows).toMatchObject([{ packs: 2, checked_at: at }, { id: 'rest', packs: 1, amount: null, pack_size: 500 }]);
  });
});

describe('the answer of the server', () => {
  it('replaces the row, whatever id it was sent with', () => {
    const shared = row('shared', milk, { packs: 2 });
    const rows = withAnswer([row('mine', milk), row('b', eggs)], 'mine', shared);
    expect(rows).toEqual([{ ...shared, joined_ids: ['mine'] }, row('b', eggs)]);
    expect(checkRow(rows, { id: 'mine', checked: true, at })[0]).toMatchObject({ id: 'shared', checked_at: at });
  });

  it('puts two rows together when the phone already had both', () => {
    const rows = [row('shared', milk), row('mine', milk, { joined_ids: ['older'] })];
    expect(withAnswer(rows, 'mine', row('shared', milk, { packs: 2 }))).toMatchObject([{ id: 'shared', packs: 2, joined_ids: ['mine', 'older'] }]);
  });
});

describe('taking back an addition', () => {
  const add = (rows: ListItemDTO[]) => addRow(rows, { id: 'mine', product: milk, at });

  it('gives back the previous quantity or removes the row', () => {
    expect(twice(takeBack, add([row('a', milk, { packs: 2 })]), { id: 'mine', previous: { packs: 2 } })).toMatchObject([{ id: 'a', packs: 2 }]);
    expect(twice(takeBack, add([]), { id: 'mine' })).toEqual([]);
  });

  it("leaves the other person's row and what is already bought", () => {
    const shared = [row('a', milk, { packs: 2, joined_ids: ['mine'] })];
    expect(takeBack(shared, { id: 'mine' })).toEqual(shared);
    const bought = [row('mine', milk, { checked_at: at })];
    expect(takeBack(bought, { id: 'mine' })).toEqual(bought);
  });
});
