/// <reference types="jest" />
import { onlineManager, QueryClientProvider } from '@tanstack/react-query';
import { useEffect } from 'react';
import { act, create, type ReactTestRenderer } from 'react-test-renderer';
import { addDays } from 'date-fns';
import { formatDateToISO } from '@/date-tools';
import { api } from '@/lib/api';
import { openChanges, useFailedChange, useWaitingChanges } from '@/lib/changes';
import { draftFromImport, recipeInput } from '@/lib/recipe-draft';
import { getSession, setSessionToken } from '@/lib/session';
import { queryClient } from '@/query-client';
import { createProductSearch } from '@/utils/product-search';
import * as account from './account';
import * as home from './home';
import * as list from './list';
import * as meals from './meals';
import * as products from './products';
import * as recipes from './recipes';
import * as shopping from './shopping';
import type * as shoppingLines from './shopping-lines';

// One week through the hooks and a real server, to see that both sides fit together. It creates its own household:
//
//   FENNE_DB=storage/phone_test.sqlite3 bin/rails db:prepare
//   FENNE_DB=storage/phone_test.sqlite3 bin/rails server -p 4137
//   EXPO_PUBLIC_API_URL=http://127.0.0.1:4137 FENNE_SERVER_TEST=1 bunx jest data/week.server --forceExit
const onServer = process.env.FENNE_SERVER_TEST ? describe : describe.skip;

jest.mock('expo-secure-store', () => {
  const values = new Map<string, string>();
  return {
    getItem: (key: string) => values.get(key) ?? null,
    getItemAsync: async (key: string) => values.get(key) ?? null,
    setItemAsync: async (key: string, value: string) => void values.set(key, value),
    deleteItemAsync: async (key: string) => void values.delete(key),
  };
});

/** React Native's fetch does not work in Jest. */
const nodeFetch = (url: string, { method, headers, body }: RequestInit) =>
  new Promise((resolve, reject) => {
    const request = jest.requireActual('http').request(url, { method, headers }, (response: any) => {
      let text = '';
      response.setEncoding('utf8').on('data', (part: string) => (text += part)).on('end', () => {
        const status = response.statusCode;
        resolve({ status, ok: status < 300, json: async () => JSON.parse(text), headers: { get: (name: string) => response.headers[name] ?? null } });
      });
    });
    // The only form here has text alone.
    if (body instanceof FormData) request.setHeader('Content-Type', 'application/x-www-form-urlencoded');
    request.on('error', reject).end(body instanceof FormData ? new URLSearchParams([...body] as [string, string][]).toString() : body);
  });

const inDays = (days: number) => formatDateToISO(addDays(new Date(), days));
const [from, to] = [inDays(-7), inDays(7)];

function useScreen() {
  return {
    household: account.useFamily().data,
    list: list.useList().data,
    home: home.useHome().data,
    products: products.useProducts().data,
    catalog: products.useCatalog().data,
    recipes: recipes.useRecipes().data,
    meals: meals.useMeals(from, to).data,
    shopping: shopping.useShopping(),
    decide: shopping.useShoppingChanges(),
    saveShopping: shopping.useSaveShopping(),
    joinFamily: account.useJoinFamily(),
    adding: home.useStockAdding(),
    updateProduct: products.useUpdateProduct(),
    createRecipe: recipes.useCreateRecipe(),
    importRecipe: recipes.useImportRecipe(),
    createMeal: meals.useCreateMeal(),
    updateMeal: meals.useUpdateMeal(),
    deleteMeal: meals.useDeleteMeal(),
    moveMeals: meals.useMoveMeals(),
    setStock: home.useSetStock(),
    confirmStock: home.useConfirmStock(),
    moveStock: home.useMoveStock(),
    undoMovement: home.useUndoMovement(),
    add: list.useAddToList(),
    setQuantity: list.useSetListQuantity(),
    check: list.useCheck(),
    uncheck: list.useUncheck(),
    remove: list.useRemoveFromList(),
    answerPack: list.useAnswerPackSize(),
    stopAsking: list.useStopAskingForPack(),
    clear: list.useClearBought(),
    waiting: useWaitingChanges().length,
    failed: useFailedChange(),
  };
}

let screen: ReturnType<typeof useScreen>;
let app: ReactTestRenderer;
function Screen() {
  const current = useScreen();
  useEffect(() => {
    screen = current;
  });
  return null;
}

const open = () => act(() => { app = create(<QueryClientProvider client={queryClient}><Screen /></QueryClientProvider>); });
const pause = (ms: number) => new Promise((done) => setTimeout(done, ms));
/** Lets everything be sent and fetched. */
async function settle() {
  await act(async () => {
    do await pause(40);
    while (queryClient.isFetching() || (onlineManager.isOnline() && queryClient.isMutating()));
    await pause(20);
  });
}
async function run<T>(task: () => T) {
  let result!: Awaited<T>;
  await act(async () => { result = await task(); });
  await settle();
  return result;
}
const createProduct = async (name: string) => {
  const created = await screen.adding.create(name);
  screen.adding.refresh(true);
  return created;
};
const productId = (name: string) => screen.products!.find((product) => product.names.some((other) => other.toLowerCase() === name.toLowerCase()))!.id;
const option = (name: string): products.ProductOption =>
  createProductSearch({ products: screen.products!, catalog: screen.catalog, language: 'pl' }).search(name).typed!;
const rowOf = (name: string) => screen.list!.find(({ product, checked_at }) => product.id === productId(name) && !checked_at)!;
const atHome = (name: string) => screen.home!.find(({ product }) => product.id === productId(name))?.fresh;
const keysOf = (value: object) => Object.keys(value).sort();

// What the types promise. TypeScript checks that nothing is missing here, and the test that the server sends the same.
type Keys<T> = Record<keyof T, true>;
const LIST: Keys<Omit<list.ListItemDTO, 'joined_ids'>> = {
  id: true, product: true, label: true, from_menu: true, from_hand: true, unit: true, amount: true, packs: true, pack_size: true,
  needed_amount: true, loose: true, added_at: true, checked_at: true, added_by: true, ask_pack: true, needed: true, at_home: true, meals: true,
};
const HOME: Keys<home.HomeItemDTO> = {
  product: true, fresh: true, frozen: true, needed: true, loose: true, since: true, expires_on: true, last_bought_on: true, meals: true,
};
const MOVEMENT: Keys<home.MovementDTO> = {
  id: true, request_id: true, kind: true, amount: true, unit: true, occurred_at: true, since: true, by_hand: true, frozen: true,
  undone: true, label: true, user: true, meal: true,
};
const PRODUCT: Keys<products.ProductDTO> = {
  id: true, name: true, names: true, aisle: true, unit: true, pack_size: true, ask_pack: true, always_have: true, keep_days: true,
  shelf_days: true, remind: true, conversions: true, catalog_id: true, picks_count: true, last_bought_at: true,
};
const RECIPE: Keys<recipes.RecipeDTO> = {
  id: true, name: true, meal_types: true, effort: true, notes: true, source_url: true, reminder_text: true, suggest: true, photo_id: true, ingredients: true,
};
const INGREDIENT: Keys<recipes.IngredientDTO> = { id: true, label: true, part: true, quantity: true, unit: true, product: true };
const IMPORTED: Keys<recipes.ImportedRecipeDTO> = { name: true, meal_types: true, effort: true, notes: true, ingredients: true, is_partial: true, problem: true };
const IMPORTED_LINE: Keys<recipes.ImportedIngredientDTO> = {
  text: true, product_id: true, name: true, label: true, part: true, quantity: true, unit: true, alternatives: true, uncertain: true,
};
const MEAL: Keys<meals.MealDTO> = { id: true, name: true, date: true, category: true, recipe_id: true };
const PLANNED = { product: true, needed: true, meals: true } as const;
const CHECK: Keys<shoppingLines.CheckItemDTO> = { ...PLANNED, frozen: true, amount: true, since: true, reminder: true };
const BUY: Keys<shoppingLines.BuyItemDTO> = {
  ...PLANNED, unit: true, packs: true, amount: true, pack_size: true, needed_amount: true, loose: true,
};

function expectShape(received: object[], promised: object) {
  expect(received.length).toBeGreaterThan(0);
  for (const item of received) expect(keysOf(item)).toEqual(keysOf(promised));
}

onServer('a week with the server', () => {
  jest.setTimeout(60_000);

  beforeAll(async () => {
    globalThis.fetch = nodeFetch as never;
    const { session_token } = await api.post<{ session_token: string }>('/guest', { name: 'Hania', timezone: 'Europe/Warsaw' });
    await setSessionToken(session_token);
    expect(getSession().token).toBe(session_token);
    open();
    void openChanges(queryClient, '1-1');
    await settle();
  });
  afterEach(() => expect(screen.failed).toBeNull());
  afterAll(() => {
    act(() => app.unmount());
    queryClient.clear();
  });

  it('plans, checks the kitchen and fills the list', async () => {
    for (const [name, pack_size] of [['masło', 200], ['jajka', 10], ['mleko', 1000]] as const) {
      const { product } = await run(() => createProduct(name));
      await run(() => screen.updateProduct.mutateAsync({ id: product.id, pack_size }));
    }
    const recipe = (name: string, ingredients: recipes.IngredientInput[]) => run(() => screen.createRecipe.mutateAsync({ name, ingredients }));
    const pancakes = await recipe('Naleśniki', [
      { name: 'mąka', quantity: 2, unit: 'cup' }, { name: 'mleko', quantity: 500, unit: 'ml' }, { name: 'jajka', quantity: 3, unit: 'szt.' },
      { name: 'liście z działki', quantity: 1, unit: 'pęczek' },
    ]);
    const scrambled = await recipe('Jajecznica', [
      { name: 'jajka', quantity: 4, unit: 'szt.' }, { name: 'masło', quantity: 20, unit: 'g' }, { name: 'sól', unit: 'do smaku' },
    ]);
    await run(() => screen.adding.add({ product_id: productId('jajka'), amount: 6, unit: 'szt.' }).then(() => screen.adding.refresh(false)));

    const breakfast = await run(() => screen.createMeal.mutateAsync({ name: scrambled.name, date: inDays(1), category: 'breakfast', recipe_id: scrambled.id }));
    const dinner = await run(() => screen.createMeal.mutateAsync({ name: pancakes.name, date: inDays(3), category: 'dinner', recipe_id: pancakes.id }));
    const pizza = await run(() => screen.createMeal.mutateAsync({ date: inDays(4), category: 'dinner', name: 'Pizza u mamy', recipe_id: null }));
    await run(() => screen.moveMeals.mutateAsync([{ meal: dinner, date: inDays(4) }, { meal: pizza, date: inDays(3) }]));
    expect(screen.meals!.find(({ id }) => id === pizza.id)!.date).toBe(inDays(3));
    await run(() => screen.deleteMeal.mutateAsync(pizza));
    await run(() => screen.updateMeal.mutateAsync({ meal: breakfast, changes: { category: 'lunch' } }));
    expect(screen.meals!.map(({ name }) => name)).toEqual(['Jajecznica', 'Naleśniki']);

    // Rows of an open shopping keep their places, so it is opened with the whole plan.
    act(() => app.unmount());
    open();
    await settle();
    expect(screen.shopping).toMatchObject({ until: inDays(4), canSave: true });
    const { check, buy, covered } = await api.post<shoppingLines.ShoppingPreviewDTO>('/shopping/preview', {});
    expectShape([...check.review, ...check.spices, ...check.have], CHECK);
    expectShape(buy, BUY);
    expect(covered).toEqual([]);
    expectShape([...check.review, ...buy].flatMap(({ meals }) => meals), { ...MEAL, needed: true });
    const line = (name: string) => screen.shopping.items!.find(({ product }) => product.id === productId(name))!;
    expect(line('jajka')).toMatchObject({ group: 'buy', atHome: 6, buy: { packs: 1, needed_amount: 1 } });
    await run(() => screen.decide.setHome(line('jajka'), 0));
    // First by the phone and then by the server.
    expect(line('jajka').buy).toMatchObject({ packs: 1, needed_amount: 7 });
    await run(() => pause(400));
    expect(line('jajka').buy).toMatchObject({ packs: 1, needed_amount: 7 });
    expect(line('liście z działki').buy).toMatchObject({ loose: { pęczek: 1 } });

    await run(() => screen.decide.setHome(line('masło'), 20));
    expect(line('masło')).toMatchObject({ atHome: 20, isChosen: false });
    await run(() => screen.decide.toggle(line('sól')));
    await run(() => screen.decide.setBuy(line('mleko'), { packs: 2 }));
    await run(() => screen.saveShopping.mutateAsync());
    expect(screen.list!.map(({ product }) => product.id).sort()).toEqual(['liście z działki', 'jajka', 'mleko', 'mąka'].map(productId).sort());
    expect(rowOf('mleko')).toMatchObject({ packs: 2, from_menu: true, meals: [{ name: 'Naleśniki', date: inDays(4) }] });
    expect(atHome('masło')).toBe(20);
  });

  it('shows the same list before and after the server answers', async () => {
    // Only the server knows these.
    const visible = () =>
      screen.list!
        .map(({ joined_ids, added_by, ask_pack, needed, at_home, meals: _, ...row }) => ({ ...row, checked_at: !!row.checked_at, added_at: null }))
        .sort((one, other) => (one.id < other.id ? -1 : 1));
    /** Makes changes without a connection and compares what the phone showed with what the server counted. */
    async function offline(...changes: (() => unknown)[]) {
      onlineManager.setOnline(false);
      for (const change of changes) await run(change);
      expect(screen.waiting).toBe(changes.length);
      const shown = visible();
      await run(() => onlineManager.setOnline(true));
      expect(screen).toMatchObject({ waiting: 0, failed: null });
      expect(visible()).toEqual(shown);
    }

    await offline(() => screen.add(option('mleko')), () => screen.add(option('masło'), { packs: 3 }), () => screen.add(option('jajka'), { amount: 4, unit: 'szt.' }));
    await offline(() => screen.check(rowOf('masło').id, { packs: 2 }), () => screen.setQuantity(rowOf('mąka').id, { amount: 1.5, unit: 'kg' }));
    await offline(() => screen.uncheck(screen.list!.find(({ product, checked_at }) => checked_at && product.id === productId('masło'))!.id));
    expect(rowOf('masło').packs).toBe(3);
    await offline(() => screen.setQuantity(rowOf('mąka').id, { packs: null }), () => screen.check(rowOf('mąka').id));
    const flour = screen.list!.find(({ product }) => product.id === productId('mąka'))!;
    expect(flour).toMatchObject({ ask_pack: true });
    await offline(() => screen.answerPack(flour.id, 100));
    expect([screen.list!.find(({ id }) => id === flour.id)!.packs, atHome('mąka')]).toEqual([3, 300]);

    const milk = rowOf('mleko');
    await offline(() => screen.remove(milk.id), () => screen.add(option('mleko')));
    const eggs = rowOf('jajka');
    await offline(() => screen.check(eggs.id, { amount: 5 }), () => screen.stopAsking(rowOf('liście z działki').id));
    await offline(() => screen.check(rowOf('liście z działki').id), () => screen.check(rowOf('jajka').id), () => screen.check(rowOf('mleko').id));

    // Somebody else adds the same product while this phone is offline.
    await run(() => createProduct('kawa'));
    onlineManager.setOnline(false);
    await run(() => screen.add(option('kawa')));
    const mine = rowOf('kawa').id;
    await api.post('/list_items', { id: `ola-${mine}`, name: 'kawa' });
    await run(() => screen.check(mine));
    await run(() => onlineManager.setOnline(true));
    const coffee = screen.list!.filter(({ product }) => product.id === productId('kawa'));
    expect(coffee).toMatchObject([{ id: `ola-${mine}`, joined_ids: [mine], checked_at: expect.any(String) }]);

    // A tick buys the row as the server has it, with what the other person added in the meantime.
    const { product: yoghurt } = await run(() => createProduct('jogurt'));
    await run(() => screen.updateProduct.mutateAsync({ id: yoghurt.id, pack_size: 150 }));
    await run(() => screen.add(option('jogurt')));
    onlineManager.setOnline(false);
    await run(() => screen.check(rowOf('jogurt').id));
    await api.post('/list_items', { id: `ola-${yoghurt.id}`, name: 'jogurt', packs: 2 });
    await run(() => onlineManager.setOnline(true));
    expect(atHome('jogurt')).toBe(450);

    // A new product is known only by its name until the server creates it.
    onlineManager.setOnline(false);
    await run(() => screen.add({ id: null, name: 'Świeczki', aisle: 'inne', unit: 'szt.', pack_size: null }));
    const candles = screen.list!.at(-1)!;
    await run(() => screen.setQuantity(candles.id, { amount: 2, unit: 'szt.' }));
    await run(() => onlineManager.setOnline(true));
    expect(screen.list!.find(({ id }) => id === candles.id)).toMatchObject({ amount: 2, product: { id: productId('Świeczki') } });
  });

  it('undoes an addition and a purchase and clears what was bought', async () => {
    const before = rowOf('masło');
    const { undo } = await run(() => screen.add(option('masło')));
    expect(rowOf('masło').packs).toBe(4);
    await run(undo);
    expect(rowOf('masło')).toMatchObject({ id: before.id, packs: 3 });

    const [purchase] = await api.get<home.MovementDTO[]>(`/products/${productId('kawa')}/movements`);
    await run(() => screen.undoMovement.mutateAsync({ id: purchase.id, undone: true }));
    expect(rowOf('kawa')).toBeTruthy();
    expect(screen.products!.find(({ id }) => id === productId('kawa'))!.last_bought_at).toBeNull();

    await run(() => screen.clear());
    expect(screen.list!.some(({ checked_at }) => checked_at)).toBe(false);
    await api.put('/list_seen');
  });

  it("takes back an addition that joined the other person's row", async () => {
    await run(() => createProduct('herbata'));
    const hers = `ola-${productId('herbata')}`;
    onlineManager.setOnline(false);
    const added = await run(() => screen.add(option('herbata')));
    await api.post('/list_items', { id: hers, name: 'herbata' });
    await run(() => onlineManager.setOnline(true));
    expect(rowOf('herbata').id).toBe(hers);
    // Another amount changes only this addition.
    const before = rowOf('herbata').amount!;
    const { undo } = await run(() => added.change({ packs: 3 }));
    expect(rowOf('herbata')).toMatchObject({ id: hers, amount: before + 2 });
    const both = rowOf('herbata');
    await run(undo);
    expect(rowOf('herbata').id).toBe(hers);
    expect(list.quantityOf(rowOf('herbata'))).not.toEqual(list.quantityOf(both));
    await run(() => screen.remove(hers));
  });

  it('corrects what is at home, also without a connection, and undoes a move', async () => {
    const butter = productId('masło');
    await run(() => screen.setStock(butter, { amount: 0, unit: 'g' }));
    expect(atHome('masło')).toBeUndefined();

    onlineManager.setOnline(false);
    const coffee = productId('kawa');
    await run(() => screen.setStock(coffee, { amount: 0, unit: 'g' }));
    await run(() => screen.confirmStock(coffee));
    expect(atHome('kawa')).toBeNull();
    await run(() => onlineManager.setOnline(true));
    expect([screen.waiting, atHome('kawa')]).toEqual([0, null]);

    await run(() => screen.setStock(butter, { amount: 300, unit: 'g' }));
    await run(() => screen.moveStock(butter, { frozen: true, amount: 100 }));
    const { id } = (await api.get<home.MovementDTO[]>(`/products/${butter}/movements`)).find(({ kind }) => kind === 'move')!;
    const butterItem = () => screen.home!.find(({ product }) => product.id === butter);
    expect(butterItem()).toMatchObject({ fresh: 200, frozen: 100 });
    await run(() => screen.undoMovement.mutateAsync({ id, undone: true }));
    expect(butterItem()).toMatchObject({ fresh: 300, frozen: 0 });
  });

  it('cooks a past meal and suggests recipes', async () => {
    await run(() => screen.setStock(productId('jajka'), { amount: 10, unit: 'szt.' }));
    const scrambled = screen.recipes!.find(({ name }) => name === 'Jajecznica')!;
    // A day at home ends in the small hours, so soon after midnight yesterday's meal is not over yet.
    const past = await run(() => screen.createMeal.mutateAsync({ name: scrambled.name, date: inDays(-2), category: 'breakfast', recipe_id: scrambled.id }));
    const history = await api.get<home.MovementDTO[]>(`/products/${productId('jajka')}/movements`);
    expect(history.find(({ kind }) => kind === 'cook')).toMatchObject({ amount: 4, meal: { id: past.id }, request_id: null });
    expect(history.find(({ kind }) => kind === 'set')?.request_id).toEqual(expect.any(String));

    await run(() => screen.createRecipe.mutateAsync({ name: 'Zupa z niczego' }));
    expect(await api.get<meals.SuggestedRecipeDTO[]>(`/meal_suggestion?date=${inDays(6)}&category=dinner`)).toEqual([
      { id: expect.any(Number), name: 'Zupa z niczego' },
    ]);
  });

  it('imports a recipe and saves its draft', async () => {
    const imported = await run(() => screen.importRecipe.mutateAsync({ text: 'Placki\nSkładniki\n1 duża cukinia\n2 jajka\nsól\nPrzygotowanie\nUsmaż 5 min.' }));
    expectShape([imported], IMPORTED);
    // A server without a key for the model.
    if (imported.problem === 'unavailable') return;
    expectShape(imported.ingredients, IMPORTED_LINE);
    const saved = await run(() => screen.createRecipe.mutateAsync(recipeInput(draftFromImport(imported))));
    expect(saved).toMatchObject({ name: 'Placki', ingredients: [{ label: 'Duża cukinia' }, { product: { id: productId('jajka') } }, {}] });
  });

  it('gets exactly what the types say', async () => {
    expectShape(await api.get<list.ListItemDTO[]>('/list_items'), LIST);
    expectShape(screen.home!, HOME);
    expectShape(await api.get<home.MovementDTO[]>(`/products/${productId('jajka')}/movements`), MOVEMENT);
    expectShape(screen.products!, PRODUCT);
    expectShape(screen.recipes!, RECIPE);
    expectShape(screen.recipes!.flatMap(({ ingredients }) => ingredients), INGREDIENT);
    expectShape(screen.meals!, MEAL);
  });

  it('has a change refused after moving to another household on another phone', async () => {
    const { id, join_code } = screen.household!;
    await api.post('/guest', { name: 'Ola', join_code });
    onlineManager.setOnline(false);
    await run(() => screen.add(option('mleko')));
    await api.post('/family/leave');
    await run(() => onlineManager.setOnline(true));
    expect(screen.failed?.error).toMatchObject({ status: 409, errors: { base: ['other_household'] } });
    act(() => screen.failed!.dismiss());
    await settle();
    expect(screen.household!.id).not.toBe(id);
    expect(screen.list).toEqual([]);
    await run(() => screen.joinFamily.mutateAsync(join_code));
    expect(screen.household!.id).toBe(id);
  });

  it('finds products of the household and of the real catalogue', async () => {
    const find = (query: string, own = screen.products!) =>
      createProductSearch({ products: own, catalog: screen.catalog, language: 'pl' }).search(query).options.map(({ name }) => name);
    expect(find('mąslo')[0]).toBe('masło');
    expect(find('salt')).not.toContain('pierś z kurczaka');
  });
});
