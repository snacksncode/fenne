import { act, create, type ReactTestRenderer } from 'react-test-renderer';
import ImportRecipeScreen from '@/app/(app)/import';
import { lastImported } from '@/lib/recipe-draft';

const mockImport = jest.fn();
const mockReplace = jest.fn();
const mockForget = jest.fn();
const mockPick = jest.fn();
let mockShared: { text: string; photos: string[] } | null = null;

jest.mock('react-i18next', () => ({ useTranslation: () => ({ t: (key: string) => key }) }));
jest.mock('expo-router', () => ({ router: { replace: (to: string) => mockReplace(to) } }));
jest.mock('react-native-safe-area-context', () => ({ useSafeAreaInsets: () => ({ bottom: 0 }) }));
jest.mock('@/data/recipes', () => ({ preparePhotos: jest.fn(), useImportRecipe: () => ({ mutateAsync: mockImport }) }));
jest.mock('@/hooks/use-styles', () => ({ useColors: () => ({}) }));
jest.mock('@/lib/haptics', () => ({ haptics: { refuse: () => {}, tap: () => {} } }));
jest.mock('@/lib/shared', () => ({ useSharedThing: () => mockShared, forgetShared: () => mockForget() }));
jest.mock('@/i18n/error-messages', () => ({ errorMessage: () => 'why' }));
jest.mock('@/lib/import-photos', () => ({
  MAX_PHOTOS: 6,
  photoToRead: async (uri: string) => {
    if (uri.includes('broken')) throw new Error();
    if (uri.includes('slow')) await new Promise((done) => setTimeout(done, 30));
    return `small-${uri}`;
  },
}));
jest.mock('@/components/recipes/photo-row', () => ({ PhotoRow: 'PhotoRow' }));
jest.mock('@/components/recipes/pick-photos', () => ({ pickPhotos: (...how: unknown[]) => mockPick(...how) }));
jest.mock('@/components/recipes/page-view', () => ({ PageView: 'PageView' }));
jest.mock('@/components/ui/sheet', () => ({ BottomSheet: 'BottomSheet' }));
jest.mock('@/components/ui/bars', () => ({ CloseButton: 'CloseButton' }));
jest.mock('@/components/ui/options', () => ({ BigButton: 'BigButton', OptionRows: 'OptionRows' }));
jest.mock('@/components/ui/rows', () => ({}));
jest.mock('@/components/native/text', () => ({ Text: 'Text' }));
jest.mock('@/components/native/touch', () => ({ Touch: 'Touch' }));
jest.mock('@/components/native/glass-touch', () => ({ GlassTouch: 'GlassTouch' }));
jest.mock('@/components/native/spinner', () => ({ Spinner: 'Spinner' }));
jest.mock('@/components/recipes/ingredient-amount', () => ({ useIngredientAmount: () => ({ quantity, unit }: { quantity: number; unit: string }) => `${quantity} ${unit}` }));

const LINK = 'https://example.com/leczo';
const TEXT = 'Leczo\n4 papryki\nPodsmaż.';
const PAGE = { title: 'Leczo', recipe: '', html: 'Leczo z papryki' };
const READ = { page: PAGE, url: `${LINK}-2`, photo: 'https://example.com/a.jpg', pictures: [] };
const IMPORTED = { name: 'Leczo', meal_types: [], effort: null, notes: null, ingredients: [], is_partial: false, problem: null };
const NO_RECIPE = { ...IMPORTED, name: null, problem: 'no_recipe' };

let app: ReactTestRenderer | undefined;
const settle = () => act(() => new Promise<void>((done) => setTimeout(done, 5)));
const open = async () => {
  act(() => { app = create(<ImportRecipeScreen />); });
  await settle();
};
const all = (type: string) => app!.root.findAllByType(type as never).map(({ props }) => props);
const field = (label = 'import_example') => app!.root.findAll(({ props }) => props.accessibilityLabel === label && props.onChangeText)[0]!.props;
const texts = () => all('Text').map(({ children }) => children);
const buttons = () => all('BigButton').map(({ text }) => text);
const press = (text: string) => act(async () => all('BigButton').find((button) => button.text === text)!.onPress());
/** Pasted into the place for a link. */
const add = (text: string) => act(async () => field().onChangeText(text));
const write = async (text: string) => {
  if (buttons().includes('import_text')) await press('import_text');
  await act(async () => field('import_text').onChangeText(text));
};
const paste = async (text: string) => {
  await add(text);
  await press('import');
};
const page = () => all('PageView')[0];
const read = (text = PAGE.html, how: 'onRead' | 'onChosen' = 'onRead') => act(async () => page()[how]({ ...READ, page: { ...PAGE, html: text } }));
const pick = async (...uris: string[]) => {
  mockPick.mockResolvedValue(uris);
  await press('import_photos');
  act(() => all('OptionRows')[0].options.find(({ name }: { name: string }) => name === 'photo_choose').onPress());
  await act(async () => all('BottomSheet')[0].onClose());
  await settle();
};

beforeEach(() => {
  act(() => app?.unmount());
  jest.clearAllMocks();
  mockImport.mockReset().mockResolvedValue(IMPORTED);
  mockShared = null;
});

it('opens the page of a link at once, shows how the recipe grows, and opens it in the form', async () => {
  let answer = (_: object) => {};
  mockImport.mockReturnValue(new Promise((done) => { answer = done; }));
  await open();
  await add(LINK);
  expect(page()).toMatchObject({ url: LINK, isShown: false });
  expect(texts()).toContain('example.com');
  await press('import');
  expect(texts()).toContain('import_opening');
  expect(mockImport).not.toHaveBeenCalled();

  await read();
  expect(texts()).toEqual(expect.arrayContaining(['Leczo', 'import_reading']));
  const { onProgress, ...sent } = mockImport.mock.calls[0][0];
  expect(sent).toEqual({ page: PAGE, photos: [] });
  await act(async () => onProgress({ name: 'Leczo z papryki', ingredients: [{ name: 'Papryka', quantity: 4, unit: 'szt.' }] }));
  expect(texts()).toEqual(expect.arrayContaining(['Leczo z papryki', 'Papryka', '4 szt.', 'import_ingredients']));
  await act(async () => onProgress({ checking: true }));
  expect(texts()).toEqual(expect.arrayContaining(['Papryka', 'import_checking']));

  await act(async () => answer(IMPORTED));
  expect(lastImported()).toEqual({ name: 'Leczo', notes: null, ingredients: [], source_url: READ.url, photo: READ.photo, pictures: [] });
  expect(mockReplace).toHaveBeenCalledWith('/new-recipe?imported=1');
});

it('waits for nothing when the page was read before', async () => {
  await open();
  await add(LINK);
  await read();
  expect(page().isShown).toBe(false);
  expect(texts()).toEqual(expect.arrayContaining(['Leczo', 'example.com']));
  await press('import');
  expect(mockImport).toHaveBeenCalledWith(expect.objectContaining({ page: PAGE }));
});

it('shows a page that says nothing for long, and takes it away as soon as it says something', async () => {
  let answer = (_: object) => {};
  mockImport.mockReturnValue(new Promise((done) => { answer = done; }));
  await open();
  await paste(LINK);
  await act(async () => page().onNeedsPerson());
  expect(page().isShown).toBe(true);
  expect(texts()).toEqual(['import_go_to_recipe']);
  expect(buttons()).toEqual([]);
  await read();
  expect(page().isShown).toBe(false);
  expect(texts()).toContain('import_reading');
  await act(async () => answer(IMPORTED));
  expect(mockReplace).toHaveBeenCalled();
});

it('shows a page without a recipe, and goes on by itself when there is one', async () => {
  mockImport.mockResolvedValue(NO_RECIPE);
  await open();
  await paste(LINK);
  await read('Zaloguj');
  expect(page().isShown).toBe(true);
  // A clock on it, or another small thing.
  await read('Zaloguj!');
  expect(mockImport).toHaveBeenCalledTimes(1);

  let answer = (_: object) => {};
  mockImport.mockReturnValue(new Promise((done) => { answer = done; }));
  await read();
  expect(page().isShown).toBe(true);
  await act(async () => mockImport.mock.calls[1][0].onProgress({ name: 'Leczo', ingredients: [{ name: 'Papryka', quantity: 4, unit: 'szt.' }] }));
  // It may still turn out to be only a part, so nothing jumps under the finger.
  expect(page().isShown).toBe(true);
  await act(async () => answer(IMPORTED));
  expect(mockReplace).toHaveBeenCalled();
});

it('shows the page when it has only a part of the recipe, and takes the whole one when it comes', async () => {
  mockImport.mockResolvedValueOnce({ ...IMPORTED, is_partial: true });
  await open();
  await paste(LINK);
  await read();
  expect(page().isShown).toBe(true);
  expect(texts()).toContain('import_show_all');
  await read('Leczo z papryki, a do tego 3 cebule, 2 cukinie i 200 g kiełbasy');
  expect(mockImport).toHaveBeenCalledTimes(2);
  expect(mockReplace).toHaveBeenCalled();
});

it('takes the part when somebody says that this is all, without reading it again', async () => {
  mockImport.mockResolvedValue({ ...IMPORTED, is_partial: true });
  await open();
  await paste(LINK);
  await read();
  await read(PAGE.html, 'onChosen');
  expect(mockImport).toHaveBeenCalledTimes(1);
  expect(mockReplace).toHaveBeenCalled();
});

it('takes a part of a recipe from photos, because there is no page to show', async () => {
  mockImport.mockResolvedValue({ ...IMPORTED, is_partial: true });
  await open();
  await pick('a.jpg');
  await press('import');
  expect(mockReplace).toHaveBeenCalled();
});

it('reads a page once more when its recipe came late, before it bothers anybody', async () => {
  let answer = (_: object) => {};
  mockImport.mockReturnValueOnce(new Promise((done) => { answer = done; }));
  await open();
  await paste(LINK);
  await read('Wczytywanie');
  await read();
  await act(async () => answer(NO_RECIPE));
  expect(mockImport.mock.calls.map(([{ page }]) => page.html)).toEqual(['Wczytywanie', PAGE.html]);
  expect(mockReplace).toHaveBeenCalled();
});

it('does not read a page for ever, and says when what somebody has chosen has no recipe', async () => {
  mockImport.mockResolvedValue(NO_RECIPE);
  await open();
  await paste(LINK);
  for (const text of ['a', 'bbbb', 'cccccccc', 'dddddddddddddddd']) await read(text);
  expect(mockImport).toHaveBeenCalledTimes(3);
  await read('dddddddddddddddd', 'onChosen');
  expect(mockImport).toHaveBeenCalledTimes(4);
  expect(texts()).toContain('import_problem.no_recipe');
});

it('does not open the recipe of a page that somebody has already left', async () => {
  let answer = (_: object) => {};
  mockImport.mockResolvedValueOnce(NO_RECIPE);
  await open();
  await paste(LINK);
  await read();
  expect(page().isShown).toBe(true);
  mockImport.mockReturnValueOnce(new Promise((done) => { answer = done; }));
  await read('Leczo, 4 papryki, 2 cebule i pomidory');
  await act(async () => page().onLeave());
  await act(async () => answer(IMPORTED));
  expect(mockReplace).not.toHaveBeenCalled();

  await read('Leczo, 4 papryki, 2 cebule i pomidory');
  expect(mockImport).toHaveBeenCalledTimes(3);
  expect(mockReplace).toHaveBeenCalledTimes(1);
});

it('reads a recipe somebody has gone to from a list that was read many times', async () => {
  mockImport.mockResolvedValue(NO_RECIPE);
  await open();
  await paste(LINK);
  for (const text of ['a', 'bbbb', 'cccccccc', 'dddddddddddddddd']) await read(text);
  mockImport.mockResolvedValue(IMPORTED);
  await act(async () => page().onRead({ ...READ, url: `${LINK}-3` }));
  expect(mockReplace).toHaveBeenCalled();
});

it('keeps the link when the page does not open, and lets write by hand', async () => {
  await open();
  await paste(LINK);
  await act(async () => page().onFail());
  expect(texts()).toEqual(expect.arrayContaining(['example.com', 'import_problem.unreachable']));
  await press('common:try_again');
  expect(page().url).toBe(LINK);
  await act(async () => page().onFail());

  await press('import_by_hand');
  expect(lastImported()).toEqual({ name: '', ingredients: [], source_url: LINK });
});

it('says why the request has failed and tries again', async () => {
  mockImport.mockRejectedValue(new TypeError('Network request failed'));
  await open();
  await paste(TEXT);
  expect(texts()).toContain('why');
  await press('common:try_again');
  expect(mockImport).toHaveBeenCalledTimes(2);
});

it('takes a text without a recipe to the preparation', async () => {
  mockImport.mockResolvedValue(NO_RECIPE);
  await open();
  await paste('4 papryki\nPodsmaż.\nPodaj.');
  expect(texts()).toContain('import_problem.no_recipe');
  expect(buttons()).not.toContain('common:try_again');
  await press('import_by_hand');
  expect(lastImported()).toEqual({ name: '', ingredients: [], notes: '<p>4 papryki</p><p>Podsmaż.</p><p>Podaj.</p>' });
});

it('does without the page when there is a whole text beside its link', async () => {
  await open();
  await paste(`${TEXT}\n${LINK}`);
  expect(page().url).toBe(LINK);
  await act(async () => page().onFail());
  expect(mockImport).toHaveBeenCalledWith(expect.objectContaining({ text: TEXT, photos: [] }));
  expect(lastImported()).toMatchObject({ name: 'Leczo', source_url: LINK });
});

it('forgets the page of a link that was taken away', async () => {
  await open();
  await add(LINK);
  await act(async () => all('Touch').find(({ accessibilityLabel }) => accessibilityLabel === 'import_link_remove')!.onPress());
  expect(page()).toBeUndefined();
  expect(all('BigButton').at(-1)).toMatchObject({ text: 'import', isOff: true });
});

it('sends several photos together with a text', async () => {
  await open();
  await pick('a', 'b');
  await pick('c');
  expect(mockPick.mock.calls).toEqual([['gallery', 6], ['gallery', 4]]);
  act(() => all('PhotoRow')[0].onRemove('small-b'));
  await write('Mniej soli');
  await press('import');
  expect(mockImport).toHaveBeenCalledWith(expect.objectContaining({ text: 'Mniej soli', photos: ['small-a', 'small-c'] }));
});

it('says why there are no photos', async () => {
  await open();
  await pick('broken');
  expect(texts()).toContain('photo_unreadable');
  expect(buttons()).not.toContain('import_by_hand');
  mockPick.mockResolvedValue('no_camera');
  await press('import_photos');
  act(() => all('OptionRows')[0].options.find(({ name }: { name: string }) => name === 'photo_take').onPress());
  await act(async () => all('BottomSheet')[0].onClose());
  expect(texts()).toContain('no_camera');
});

it('reads a shared link and shared photos at once', async () => {
  mockShared = { text: LINK, photos: [] };
  await open();
  expect(mockForget).toHaveBeenCalled();
  expect(page().url).toBe(LINK);

  mockShared = { text: '', photos: ['a'] };
  act(() => app!.update(<ImportRecipeScreen key="2" />));
  await settle();
  expect(mockImport).toHaveBeenCalledWith(expect.objectContaining({ photos: ['small-a'] }));
});

it('takes what is shared while it is open, in place of what was there', async () => {
  await open();
  await add(LINK);
  mockShared = { text: TEXT, photos: ['a'] };
  act(() => app!.update(<ImportRecipeScreen />));
  mockShared = null;
  await settle();
  expect(mockImport).toHaveBeenCalledWith(expect.objectContaining({ text: TEXT, photos: ['small-a'] }));
  // The link that was there before has nothing to do with it.
  expect(lastImported()).not.toHaveProperty('source_url');
});

it('forgets pictures that were still being made ready when something else was shared', async () => {
  mockImport.mockReturnValue(new Promise(() => {}));
  await open();
  await pick('slow');
  mockShared = { text: '', photos: ['a'] };
  act(() => app!.update(<ImportRecipeScreen />));
  mockShared = null;
  await act(() => new Promise<void>((done) => setTimeout(done, 50)));
  expect(mockImport).toHaveBeenCalledWith(expect.objectContaining({ photos: ['small-a'] }));
});

it('does nothing when it was closed before the answer', async () => {
  let answer = (_: object) => {};
  mockImport.mockReturnValue(new Promise((done) => { answer = done; }));
  await open();
  await paste(TEXT);
  act(() => app!.unmount());
  await act(async () => answer(IMPORTED));
  expect(mockReplace).not.toHaveBeenCalled();
});
