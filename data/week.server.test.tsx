/// <reference types="jest" />
import { onlineManager, QueryClientProvider } from '@tanstack/react-query';
import { useEffect } from 'react';
import { act, create, type ReactTestRenderer } from 'react-test-renderer';
import { addDays } from 'date-fns';
import { formatDateToISO } from '@/date-tools';
import { api } from '@/lib/api';
import { useFailedChange, useWaitingChanges } from '@/lib/changes';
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

// One week through the hooks and a real server, to see that both sides fit together. It creates its own household:
//
//   FENNE_DB=storage/phone_test.sqlite3 bin/rails db:prepare
//   FENNE_DB=storage/phone_test.sqlite3 bin/rails server -p 4137
//   EXPO_PUBLIC_API_URL=http://127.0.0.1:4137 FENNE_SERVER_TEST=1 bunx jest data/week.server --forceExit
const onServer = process.env.FENNE_SERVER_TEST ? describe : describe.skip;

jest.mock('expo-secure-store', () => {
  const values = new Map<string, string>();
  return {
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
    request.on('error', reject).end(body);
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
    suggestion: meals.useMealSuggestion({ date: inDays(6), category: 'dinner' }).data,
    shopping: shopping.useShopping(),
    decide: shopping.useShoppingChanges(),
    saveShopping: shopping.useSaveShopping(),
    undoShopping: shopping.useUndoShopping(),
    joinFamily: account.useJoinFamily(),
    createProduct: products.useCreateProduct(),
    updateProduct: products.useUpdateProduct(),
    createRecipe: recipes.useCreateRecipe(),
    importRecipe: recipes.useImportRecipe(),
    createMeal: meals.useCreateMeal(),
    updateMeal: meals.useUpdateMeal(),
    deleteMeal: meals.useDeleteMeal(),
    restoreMeal: meals.useRestoreMeal(),
    swapMeals: meals.useSwapMeals(),
    addStock: home.useAddStock(),
    setStock: home.useSetStock(),
    confirmStock: home.useConfirmStock(),
    moveStock: home.useMoveStock(),
    undoMovement: home.useUndoMovement(),
    add: list.useAddToList(),
    setQuantity: list.useSetListQuantity(),
    check: list.useCheck(),
    uncheck: list.useUncheck(),
    remove: list.useRemoveFromList(),
    restore: list.useRestoreToList(),
    answerPack: list.useAnswerPackSize(),
    stopAsking: list.useStopAskingForPack(),
    clear: list.useClearBought(),
    undoClear: list.useUndoClearBought(),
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
  product: true, fresh: true, frozen: true, needed: true, loose: true, free: true, since: true, expires_on: true, last_bought_on: true, meals: true,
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
const INGREDIENT: Keys<recipes.IngredientDTO> = { id: true, label: true, quantity: true, unit: true, product: true };
const IMPORTED: Keys<recipes.ImportedRecipeDTO> = { name: true, photo_url: true, source_url: true, notes: true, ingredients: true, problem: true };
const IMPORTED_LINE: Keys<recipes.ImportedIngredientDTO> = {
  text: true, product_id: true, name: true, label: true, quantity: true, unit: true, uncertain: true,
};
const MEAL: Keys<meals.PlannedMealDTO> = { id: true, name: true, date: true, category: true, recipe_id: true, repeats: true };
const PLANNED = { product: true, needed: true, last_bought_on: true, meals_since: true, meals: true } as const;
const CHECK: Keys<shopping.CheckItemDTO> = { ...PLANNED, frozen: true, amount: true, since: true, reminder: true };
const BUY: Keys<shopping.BuyItemDTO> = {
  ...PLANNED, unit: true, packs: true, amount: true, pack_size: true, needed_amount: true, loose: true, at_home: true, on_list: true,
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
    act(() => { app = create(<QueryClientProvider client={queryClient}><Screen /></QueryClientProvider>); });
    await settle();
  });
  afterEach(() => expect(screen.failed).toBeNull());
  afterAll(() => {
    act(() => app.unmount());
    queryClient.clear();
  });

  it('plans, checks the kitchen and fills the list', async () => {
    for (const [name, pack_size] of [['masło', 200], ['jajka', 10], ['mleko', 1000]] as const) {
      const { product } = await run(() => screen.createProduct.mutateAsync(name));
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
    await run(() => screen.addStock.mutateAsync({ product_id: productId('jajka'), amount: 6, unit: 'szt.' }));

    const breakfast = await run(() => screen.createMeal.mutateAsync({ date: inDays(1), category: 'breakfast', recipe_id: scrambled.id }));
    const dinner = await run(() => screen.createMeal.mutateAsync({ date: inDays(3), category: 'dinner', recipe_id: pancakes.id }));
    const pizza = await run(() => screen.createMeal.mutateAsync({ date: inDays(4), category: 'dinner', title: 'Pizza u mamy' }));
    await run(() => screen.swapMeals.mutateAsync([dinner.id, pizza.id]));
    expect(screen.meals!.find(({ id }) => id === pizza.id)!.date).toBe(inDays(3));
    await run(() => screen.deleteMeal.mutateAsync(pizza.id));
    await run(() => screen.restoreMeal.mutateAsync(pizza.id));
    await run(() => screen.updateMeal.mutateAsync({ id: breakfast.id, category: 'lunch' }));
    expect(screen.meals!.map(({ name }) => name)).toEqual(['Jajecznica', 'Pizza u mamy', 'Naleśniki']);

    expect(screen.shopping).toMatchObject({ until: inDays(4), canSave: true });
    const { check, buy } = await api.post<shopping.ShoppingPreviewDTO>('/shopping/preview', {});
    expectShape([...check.review, ...check.spices, ...check.have], CHECK);
    expectShape(buy, BUY);
    const eggs = screen.shopping.check!.review.find(({ product }) => product.id === productId('jajka'))!;
    expect(eggs.amount).toBe(6);
    await run(() => screen.decide.answer(eggs, 'gone'));
    await run(() => screen.shopping.count());
    const toBuy = (name: string) => screen.shopping.buy!.find(({ product }) => product.id === productId(name));
    expect(toBuy('jajka')).toMatchObject({ packs: 1, needed_amount: 7 });
    expect(toBuy('liście z działki')).toMatchObject({ loose: { pęczek: 1 } });

    await run(() => screen.decide.setEnough(productId('masło'), true));
    await run(() => screen.decide.setChosen(productId('sól'), false));
    await run(() => screen.decide.setBuyQuantity(productId('mleko'), { packs: 2 }));
    const saved = await run(() => screen.saveShopping.mutateAsync());
    expect(screen.list!.map(({ product }) => product.id).sort()).toEqual(['liście z działki', 'jajka', 'mleko', 'mąka'].map(productId).sort());
    expect(rowOf('mleko')).toMatchObject({ packs: 2, from_menu: true, meals: [{ name: 'Naleśniki', date: inDays(4) }] });
    expect(atHome('masło')).toBe(20);

    await run(() => screen.undoShopping.mutateAsync(saved.id));
    expect([screen.list, atHome('jajka')]).toEqual([[], 6]);
    await run(() => screen.saveShopping.mutateAsync());
    expect(screen.list!.length).toBeGreaterThan(0);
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
    expect(rowOf('masło').packs).toBe(4);
    await offline(() => screen.setQuantity(rowOf('mąka').id, { packs: null }), () => screen.check(rowOf('mąka').id));
    const flour = screen.list!.find(({ product }) => product.id === productId('mąka'))!;
    expect(flour).toMatchObject({ ask_pack: true });
    await offline(() => screen.answerPack(flour.id, 100));
    expect([screen.list!.find(({ id }) => id === flour.id)!.packs, atHome('mąka')]).toEqual([3, 300]);

    const milk = rowOf('mleko');
    await offline(() => screen.remove(milk.id), () => screen.add(option('mleko')), () => screen.restore(milk));
    const eggs = rowOf('jajka');
    await offline(() => screen.check(eggs.id, { amount: 5 }), () => screen.stopAsking(rowOf('liście z działki').id));
    await offline(() => screen.check(rowOf('liście z działki').id), () => screen.check(rowOf('jajka').id), () => screen.check(rowOf('mleko').id));

    // Somebody else adds the same product while this phone is offline.
    await run(() => screen.createProduct.mutateAsync('kawa'));
    onlineManager.setOnline(false);
    await run(() => screen.add(option('kawa')));
    const mine = rowOf('kawa').id;
    await api.post('/list_items', { id: `gaba-${mine}`, name: 'kawa' });
    await run(() => screen.check(mine));
    await run(() => onlineManager.setOnline(true));
    const coffee = screen.list!.filter(({ product }) => product.id === productId('kawa'));
    expect(coffee).toMatchObject([{ id: `gaba-${mine}`, joined_ids: [mine], checked_at: expect.any(String) }]);

    // A new product is known only by its name until the server creates it.
    onlineManager.setOnline(false);
    await run(() => screen.add({ id: null, name: 'Świeczki', aisle: 'inne', unit: 'szt.', pack_size: null }));
    const candles = screen.list!.at(-1)!;
    await run(() => screen.setQuantity(candles.id, { amount: 2, unit: 'szt.' }));
    await run(() => onlineManager.setOnline(true));
    expect(screen.list!.find(({ id }) => id === candles.id)).toMatchObject({ amount: 2, product: { id: productId('Świeczki') } });
  });

  it('undoes an addition, clearing and a purchase', async () => {
    const before = rowOf('masło');
    const { undo } = await run(() => screen.add(option('masło')));
    expect(rowOf('masło').packs).toBe(5);
    await run(undo);
    expect(rowOf('masło')).toMatchObject({ id: before.id, packs: 4 });

    const bought = screen.list!.filter(({ checked_at }) => checked_at).length;
    const ids = await run(() => screen.clear.mutateAsync());
    expect(screen.list!.some(({ checked_at }) => checked_at)).toBe(false);
    await run(() => screen.undoClear.mutateAsync(ids));
    expect(screen.list!.filter(({ checked_at }) => checked_at)).toHaveLength(bought);

    const [purchase] = await api.get<home.MovementDTO[]>(`/products/${productId('kawa')}/movements`);
    await run(() => screen.undoMovement.mutateAsync({ id: purchase.id, undone: true }));
    expect(rowOf('kawa')).toBeTruthy();
    expect(screen.products!.find(({ id }) => id === productId('kawa'))!.last_bought_at).toBeNull();
    await api.put('/list_seen');
  });

  it("takes back an addition that joined the other person's row", async () => {
    await run(() => screen.createProduct.mutateAsync('herbata'));
    onlineManager.setOnline(false);
    const { undo } = await run(() => screen.add(option('herbata')));
    await api.post('/list_items', { id: 'gaba-tea', name: 'herbata' });
    await run(() => onlineManager.setOnline(true));
    expect(rowOf('herbata').id).toBe('gaba-tea');
    const both = rowOf('herbata');
    await run(undo);
    expect(rowOf('herbata').id).toBe('gaba-tea');
    expect(list.quantityOf(rowOf('herbata'))).not.toEqual(list.quantityOf(both));
    await run(() => screen.remove('gaba-tea'));
  });

  it('undoes corrections at home, also those made without a connection', async () => {
    const butter = productId('masło');
    const before = atHome('masło');
    const undo = await run(() => screen.setStock(butter, { amount: 0, unit: 'g' }));
    expect(atHome('masło')).toBeUndefined();
    await run(undo);
    expect(atHome('masło')).toBe(before);

    onlineManager.setOnline(false);
    const coffee = productId('kawa');
    await run(() => screen.setStock(coffee, { amount: 0, unit: 'g' }));
    const undoHave = await run(() => screen.confirmStock(coffee));
    expect(atHome('kawa')).toBeNull();
    await run(undoHave);
    expect(atHome('kawa')).toBeUndefined();
    await run(() => onlineManager.setOnline(true));
    expect([screen.waiting, atHome('kawa')]).toEqual([0, undefined]);

    await run(() => screen.setStock(butter, { amount: 300, unit: 'g' }));
    const { id } = await run(() => screen.moveStock.mutateAsync({ product_id: butter, frozen: true, amount: 100, unit: 'g' }));
    const butterItem = () => screen.home!.find(({ product }) => product.id === butter);
    expect(butterItem()).toMatchObject({ fresh: 200, frozen: 100 });
    await run(() => screen.undoMovement.mutateAsync({ id, undone: true }));
    expect(butterItem()).toMatchObject({ fresh: 300, frozen: 0 });
  });

  it('cooks a past meal and shows repeats and an idea', async () => {
    await run(() => screen.setStock(productId('jajka'), { amount: 10, unit: 'szt.' }));
    const scrambled = screen.recipes!.find(({ name }) => name === 'Jajecznica')!;
    const past = await run(() => screen.createMeal.mutateAsync({ date: inDays(-1), category: 'breakfast', recipe_id: scrambled.id }));
    const history = await api.get<home.MovementDTO[]>(`/products/${productId('jajka')}/movements`);
    expect(history.find(({ kind }) => kind === 'cook')).toMatchObject({ amount: 4, meal: { id: past.id }, request_id: null });
    expect(history.find(({ kind }) => kind === 'set')?.request_id).toEqual(expect.any(String));

    await run(() => screen.createMeal.mutateAsync({ date: inDays(1), category: 'dinner', recipe_id: scrambled.id }));
    expect(screen.meals!.filter(({ date }) => date === inDays(1)).at(-1)!.repeats).toContainEqual({ kind: 'recipe', number: expect.any(Number) });
    await run(() => screen.createRecipe.mutateAsync({ name: 'Zupa z niczego' }));
    expect(screen.suggestion).toEqual({ recipe: { id: expect.any(Number), name: 'Zupa z niczego' }, reason: 'never_planned', product: null });
  });

  it('imports a recipe and saves its draft', async () => {
    const imported = await run(() => screen.importRecipe.mutateAsync({ text: 'Placki\nSkładniki\n1 duża cukinia\n2 jajka\nsól\nPrzygotowanie\nUsmaż 5 min.' }));
    expectShape([imported], IMPORTED);
    expectShape(imported.ingredients, IMPORTED_LINE);
    const saved = await run(() => screen.createRecipe.mutateAsync(recipeInput(draftFromImport(imported))));
    expect(saved).toMatchObject({ name: 'Placki', ingredients: [{ label: 'duża cukinia' }, { product: { id: productId('jajka') } }, {}] });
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
    await api.post('/guest', { name: 'Gaba', join_code });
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
