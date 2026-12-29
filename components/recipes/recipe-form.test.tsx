import type { ReactElement } from 'react';
import { getDefaultStore } from 'jotai';
import { TextInput } from 'react-native';
import { act, create, type ReactTestRenderer } from 'react-test-renderer';
import type { RecipeDTO } from '@/data/recipes';
import { askedAtom } from '@/lib/ask';
import { Growing } from './form-parts';
import { RecipeForm } from './recipe-form';
import { TextEditor } from './text-editor';
import { TextPicture } from './text-picture';

const mockCreate = jest.fn();
const mockUpdate = jest.fn();
const mockImport = jest.fn();
const mockSavePhoto = jest.fn();
const mockDeletePhoto = jest.fn();
const mockSavePictures = jest.fn();
const mockPickPhoto = jest.fn();
const mockShowMessage = jest.fn();
const mockRemove = jest.fn();
const mockRouter = { back: jest.fn(), dismissTo: jest.fn(), dismiss: jest.fn() };
let mockPrevious = 'recipe/[id]';

// Everything from a hook stays the same between renders, as in the app, or the test about typing would prove nothing.
jest.mock('react-i18next', () => {
  const translation = { t: (key: string) => key };
  return { useTranslation: () => translation };
});
jest.mock('expo-router', () => ({
  router: { back: () => mockRouter.back(), dismissTo: (to: string) => mockRouter.dismissTo(to), dismiss: (count: number) => mockRouter.dismiss(count) },
  useIsFocused: () => true,
  useNavigation: () => ({ setOptions: () => {}, isFocused: () => true, getState: () => ({ routes: [{ name: mockPrevious }, { name: 'form' }] }) }),
}));
jest.mock('expo-status-bar', () => ({ StatusBar: 'StatusBar' }));
jest.mock('react-native-sortables', () => ({
  useItemContext: () => ({ activationAnimationProgress: { get: () => 0 } }),
  Grid: ({ data, renderItem }: { data: { key: string }[]; renderItem: (row: object) => ReactElement }) =>
    data.map((item, index) => ({ ...renderItem({ item, index }), key: item.key })),
}));
jest.mock('@/components/native/drag-handle', () => ({ DragHandle: 'DragHandle' }));
jest.mock('react-native-keyboard-controller', () => ({
  KeyboardAwareScrollView: 'KeyboardAwareScrollView', useReanimatedKeyboardAnimation: () => ({ progress: { get: () => 0 } }),
}));
jest.mock('react-native-safe-area-context', () => ({ useSafeAreaInsets: () => ({ top: 0, bottom: 0 }) }));
jest.mock('@tanstack/react-query', () => ({ usePrefetchQuery: () => {} }));
jest.mock('@/data/account', () => ({ useMe: () => ({ data: { id: 1 } }), useFamily: () => ({ data: { id: 10 } }) }));
jest.mock('@/data/meals', () => ({ CATEGORIES: ['lunch', 'dinner'] }));
jest.mock('@/data/products', () => {
  const index = { search: (name: string) => ({ options: [], foundBy: new Map(), typed: { id: null, name, unit: 'szt.' }, meant: null, isNew: true }) };
  return { useProductIndex: () => index };
});
jest.mock('@/data/recipes', () => ({
  useCreateRecipe: () => ({ mutateAsync: mockCreate }),
  useUpdateRecipe: () => ({ mutateAsync: mockUpdate }),
  useImportRecipe: () => ({ mutateAsync: mockImport }),
  useSetRecipePhoto: () => ({ mutateAsync: mockSavePhoto }),
  useDeleteRecipePhoto: () => ({ mutateAsync: mockDeletePhoto }),
  useSetRecipePictures: () => ({ mutateAsync: mockSavePictures }),
  recipePicture: (id: number, key: string) => ({ uri: `${id}/${key}` }),
}));
jest.mock('@/query-client', () => ({ queryClient: { getQueryData: () => undefined } }));
jest.mock('@/hooks/use-styles', () => {
  const [colors, meals] = [{}, new Proxy({}, { get: () => ({}) })];
  return { useColors: () => colors, useMealColors: () => meals, createStyles: () => () => colors };
});
jest.mock('@/hooks/use-delayed', () => ({ useDelayed: (isOn: boolean) => isOn }));
jest.mock('@/lib/haptics', () => ({ haptics: { refuse: () => {}, done: () => {}, select: () => {} } }));
jest.mock('@/lib/message', () => ({
  hideMessage: () => {},
  showMessage: (message: object) => mockShowMessage(message),
  showError: (error: unknown, _: unknown, { what, ...more }: { what?: string } = {}) => mockShowMessage({ ...more, error, what }),
}));
jest.mock('@/components/recipes/use-photo', () => ({ usePickPhoto: () => mockPickPhoto }));
jest.mock('@/components/recipes/use-remove-recipe', () => ({ useRemoveRecipe: () => mockRemove }));
jest.mock('@/components/recipes/ingredients-editor', () => ({ IngredientsEditor: 'IngredientsEditor' }));
jest.mock('@/components/recipes/ingredient-sheet', () => ({ IngredientSheet: 'IngredientSheet' }));
jest.mock('@/components/recipes/notes-editor', () => ({ NotesEditor: 'NotesEditor', NotesToolbar: 'NotesToolbar' }));
jest.mock('@/components/ui/recipe-photo', () => ({ RecipePhoto: 'RecipePhoto', useLost: () => [[], () => {}] }));
jest.mock('@/components/native/text', () => ({ Text: 'Text', MOST: {} }));
jest.mock('@/components/native/touch', () => ({ Touch: 'Touch' }));
jest.mock('@/components/native/glass', () => ({ Glass: 'View', NoGlass: ({ children }: { children: unknown }) => children }));
jest.mock('@/components/native/glass-touch', () => ({ GlassTouch: 'Touch' }));
jest.mock('@/components/recipes/toolbar', () => ({ Tool: 'Tool', Toolbar: 'Toolbar', ToolSpace: 'ToolSpace' }));
jest.mock('@/components/ui/bars', () => ({ BackButton: 'BackButton', CloseButton: 'CloseButton', TopButton: 'TopButton', useTabsBottom: () => 0 }));
jest.mock('@/components/ui/dish-photo', () => ({ DishPhoto: 'DishPhoto' }));
jest.mock('@/components/ui/options', () => ({ BigButton: 'BigButton', OptionRows: 'OptionRows' }));
jest.mock('@/components/ui/switch', () => ({ Switch: 'Switch' }));
jest.mock('@/components/ui/dropdown', () => ({ Dropdown: 'Dropdown' }));
jest.mock('@/components/ui/portal', () => ({ Portal: ({ children }: { children: unknown }) => children, PortalHost: 'PortalHost' }));
jest.mock('@/components/ui/sheet', () => ({ BottomSheet: 'BottomSheet' }));
jest.mock('@/components/ui/veil', () => ({ TopBand: 'TopBand', TopStop: 'TopStop' }));

const recipe: RecipeDTO = {
  id: 7, name: 'Leczo', meal_types: ['dinner'], effort: 'normal', notes: null, source_url: null, reminder_text: null,
  suggest: true, photo_id: null,
  ingredients: [{ id: 1, label: null, quantity: 4, unit: 'szt.', product: { id: 5, name: 'Papryka', aisle: 'warzywa' } }],
};

let app: ReactTestRenderer | undefined;
const open = async (edited?: RecipeDTO) => {
  act(() => app?.unmount());
  await act(async () => { app = create(<RecipeForm recipe={edited} />); });
};
const find = (type: string) => app!.root.findByType(type as never).props;
const field = (label: string) => app!.root.findAll((node) => node.props.accessibilityLabel === label && node.props.onChangeText)[0]!.props;
const nameField = () => field('name');
const write = (name: string) => act(async () => nameField().onChangeText(name));
const save = () => act(async () => { find('BigButton').onPress(); });
const remind = (text: string) => act(async () => field('reminder').onChangeText(text));
const press = (name: string) =>
  act(async () => app!.root.findAll(({ props, type }) => typeof type !== 'string' && props.name === name && props.onPress)[0]!.props.onPress());
const sheet = (type: string) => app!.root.findAllByType(type as never)[0]!.props;
const addPhoto = async () => {
  mockPickPhoto.mockResolvedValue('file://a.jpg');
  await act(async () => find('TopButton').onPress());
  await act(async () => sheet('OptionRows').options.find(({ name }: { name: string }) => name === 'photo_choose').onPress());
  await act(async () => app!.root.findAllByType('BottomSheet' as never).at(-1)!.props.onClose());
};

// The one for tests does not have it.
Object.assign(TextInput.prototype, { setSelection: () => {} });

beforeEach(() => {
  jest.clearAllMocks();
  mockCreate.mockReset().mockResolvedValue({ id: 7 });
  mockUpdate.mockReset().mockResolvedValue({ id: 7 });
  mockSavePhoto.mockReset().mockResolvedValue(undefined);
  mockSavePictures.mockReset().mockResolvedValue(undefined);
  mockPrevious = 'recipe/[id]';
  getDefaultStore().set(askedAtom, null);
});

it('says that a photo takes long and saves nothing once more', async () => {
  mockSavePhoto.mockReturnValue(new Promise(() => {}));
  await open();
  await write('Leczo');
  await addPhoto();
  await save();
  expect(find('BigButton')).toMatchObject({ text: 'photo_sending', isBusy: true });
  await save();
  expect(mockCreate).toHaveBeenCalledTimes(1);
});

it('saves the recipe and leaves also when the photo has failed', async () => {
  mockPrevious = '(tabs)';
  mockSavePhoto.mockRejectedValue(new TypeError('Network request failed'));
  await open();
  await write('Leczo');
  await addPhoto();
  await save();
  expect(mockShowMessage).toHaveBeenCalledWith({ text: 'photo_failed', path: '/recipe/7', stays: true });
  expect(mockRouter.dismissTo).toHaveBeenCalledWith('/recipe/7');
});

it.each([
  ['closes down to the Menu with the dish in it', true, () => expect(mockRouter.dismiss).toHaveBeenCalledWith(2)],
  ['goes back to the dishes when only the Menu has failed', false, () => expect(mockRouter.back).toHaveBeenCalled()],
])('%s', async (_, isPlanned, expectEnd) => {
  mockPrevious = 'add-meal';
  const plan = jest.fn(async () => isPlanned);
  await act(async () => { app = create(<RecipeForm start={{ name: 'Rosół ', ingredients: [], meal_types: ['dinner'] }} onPlan={plan} />); });
  await save();
  expect(plan).toHaveBeenCalledWith({ name: 'Rosół', recipe_id: 7 });
  expectEnd();
});

it('cannot be saved without a name', async () => {
  await open();
  expect(find('BigButton').isOff).toBe(true);
  await write('Leczo');
  expect(find('BigButton').isOff).toBe(false);
});

it('cannot be saved until somebody has chosen between butter and oil', async () => {
  const [butter, oil] = [{ product_id: 1, name: 'Masło', label: null, quantity: 150, unit: 'g' }, { product_id: 2, name: 'Olej', label: null, quantity: 120, unit: 'ml' }];
  await act(async () => { app = create(<RecipeForm start={{ name: 'Ciasto', ingredients: [{ ...butter, alternatives: [oil] }] }} />); });
  expect(find('BigButton')).toMatchObject({ text: 'left_to_choose', isQuiet: true, isOff: false });
  await save();
  expect(mockCreate).not.toHaveBeenCalled();
  const { rows, onDecide } = find('IngredientsEditor');
  await act(async () => onDecide(rows[0].key, oil));
  expect(find('BigButton')).toMatchObject({ text: 'save', isQuiet: false });
  await save();
  const { name: _, ...sent } = oil;
  expect(mockCreate.mock.calls[0][0].ingredients).toEqual([sent]);
});

it('keeps everything after a failure and says so until the screen is left', async () => {
  const lost = new TypeError('Network request failed');
  mockCreate.mockRejectedValueOnce(lost);
  await open();
  await write('Leczo');
  await save();
  expect(mockShowMessage).toHaveBeenCalledWith({ error: lost, what: 'save_failed', stays: true });
  expect(find('BigButton')).toMatchObject({ isBusy: false, isOff: false });
  expect(nameField().value).toBe('Leczo');
  await save();
  expect(mockCreate.mock.calls[1]).toEqual(mockCreate.mock.calls[0]);
});

it('sends once when the check is touched twice', async () => {
  mockCreate.mockReturnValue(new Promise(() => {}));
  await open();
  await write('Leczo');
  await act(async () => {
    find('BigButton').onPress();
    find('BigButton').onPress();
  });
  expect(mockCreate).toHaveBeenCalledTimes(1);
  expect(find('BigButton').isBusy).toBe(true);
});

it('keeps the parts that the recipe has, also when one is moved or loses its name', async () => {
  const [papryka] = recipe.ingredients;
  const line = (id: number, part: string | null) => ({ ...papryka!, id, label: `${id}`, part });
  const partsSent = () => mockUpdate.mock.lastCall[0].ingredients.map(({ label, part }: { label: string; part?: string }) => [label, part]);
  const divided = { ...recipe, ingredients: [line(1, 'Ciasto'), line(2, 'Ciasto'), line(3, 'Polewa'), line(4, null)] };
  await open(divided);
  expect(find('IngredientsEditor').rows.map((row: { heading?: string; label?: string }) => row.heading ?? row.label)).toEqual(['Ciasto', '1', '2', 'Polewa', '3', '', '4']);
  await remind('Wyjmij mięso');
  await save();
  expect(mockUpdate.mock.lastCall).toEqual([{ id: 7, reminder_text: 'Wyjmij mięso' }]);

  await open(divided);
  const { rows, onChange } = find('IngredientsEditor');
  await act(async () => onChange([rows[0], rows[1], rows[3], rows[2], rows[4]]));
  await act(async () => find('IngredientsEditor').onRename(rows[0].key, 'Spód '));
  await save();
  expect(partsSent()).toEqual([['1', 'Spód'], ['2', 'Polewa'], ['3', 'Polewa']]);
});

it('changes one paragraph and leaves the rest of the notes as it was', async () => {
  const notes = '<h2>Sos</h2><p>Podsmaż paprykę.</p><p>Duś.</p><h2>Notatki</h2><p>Lepsze na drugi dzień</p>';
  await open({ ...recipe, notes });
  await remind('Wyjmij mięso');
  await save();
  expect(mockUpdate).toHaveBeenLastCalledWith({ id: 7, reminder_text: 'Wyjmij mięso' });

  await open({ ...recipe, notes });
  expect(field('part').value).toBe('Sos');
  expect(words()).toEqual(['# Sos', 'Podsmaż paprykę.', 'Duś.', '# Notatki', 'Lepsze na drugi dzień']);
  await act(async () => parts()[2]!.onChangeText('Duś 20 minut.'));
  await save();
  expect(mockUpdate).toHaveBeenLastCalledWith({ id: 7, notes: notes.replace('<p>Duś.</p>', '<p>Duś 20 minut.</p>') });
});

it('leaves the ingredients and the text alone while something else is being written', async () => {
  await open({ ...recipe, notes: 'Podsmaż paprykę.\nDuś.' });
  // Props that are the same object belong to a component that was not drawn again.
  const drawn = () => [find('IngredientsEditor'), app!.root.findByType(TextEditor).props];
  const [ingredients, steps] = drawn();
  await write('Leczo babci');
  await remind('Wyjmij mięso');
  expect(drawn()[0]).toBe(ingredients);
  expect(drawn()[1]).toBe(steps);
  await act(async () => find('IngredientsEditor').onWrite('cebula'));
  expect(find('IngredientsEditor').adding).toBe('cebula');
  expect(drawn()[1]).toBe(steps);
});

const parts = () => app!.root.findAllByType(Growing).map(({ props }) => props).filter(({ accessibilityLabel }) => /^(part|paragraph)$/.test(accessibilityLabel));
const words = () => parts().map(({ accessibilityLabel, value }) => (accessibilityLabel === 'part' ? `# ${value}` : value));
const tool = (name: string) => act(async () => app!.root.findAllByType('Tool' as never).find(({ props }) => props.name === name)!.props.onPress());

it('writes the text like in a notebook', async () => {
  await open({ ...recipe, notes: 'Zagnieć. Odstaw.\nUpiecz.' });
  const press = (index: number, start: number, key: 'Enter' | 'Backspace') =>
    act(async () => {
      const field = parts()[index]!;
      field.onFocus();
      field.onSelectionChange({ nativeEvent: { selection: { start, end: start } } });
      if (key === 'Enter') field.onSubmitEditing();
      else field.onKeyPress({ nativeEvent: { key } });
    });
  await press(0, 8, 'Enter');
  expect(words()).toEqual(['Zagnieć.', 'Odstaw.', 'Upiecz.']);
  await press(2, 0, 'Backspace');
  expect(words()).toEqual(['Zagnieć.', 'Odstaw. Upiecz.']);
  await press(1, 3, 'Backspace');
  expect(words()).toEqual(['Zagnieć.', 'Odstaw. Upiecz.']);
  await act(async () => parts()[1]!.onChangeText('Odstaw.\nUpiecz.\nPodaj.'));
  expect(words()).toEqual(['Zagnieć.', 'Odstaw.', 'Upiecz.', 'Podaj.']);
});

it('makes a heading and a tip out of a paragraph', async () => {
  await open({ ...recipe, notes: 'Ciasto\nZagnieć.\nPyszne' });
  await act(async () => parts()[0]!.onFocus());
  await tool('part');
  expect(words()).toEqual(['# Ciasto', 'Zagnieć.', 'Pyszne']);
  await act(async () => parts()[2]!.onFocus());
  await tool('tip');
  // As the phone does once the field stands under its paragraph.
  await act(async () => field('tip').onFocus!({} as never));
  await act(async () => field('tip').onBlur!({} as never));
  await save();
  expect(mockUpdate).toHaveBeenLastCalledWith({ id: 7, notes: '<h2>Ciasto</h2><p>Zagnieć.</p><blockquote><p>Pyszne</p></blockquote>' });
});

it('puts the name of an ingredient in the text, without what is done to it', async () => {
  const [one] = recipe.ingredients;
  const butter = { ...one!, id: 2, label: 'Masło, miękkie', product: { ...one!.product, id: 6, name: 'Masło' } };
  await open({ ...recipe, notes: 'Pokrój papryki. Rozpuść', ingredients: [...recipe.ingredients, butter] });
  await act(async () => parts()[0]!.onFocus());
  await tool('ingredient_insert');
  const choices = app!.root.findAllByType('Touch' as never).filter(({ props }) => ['Masło', 'Papryka'].includes(props.children.props?.children));
  expect(choices.map(({ props }) => props.children.props.children)).toEqual(['Papryka', 'Masło']);
  await act(async () => choices[1]!.props.onPress());
  expect(words()).toEqual(['Pokrój papryki. Rozpuść masło']);
});

describe('arranging', () => {
  const long = 'duś 20 min '.repeat(30).trim();
  const written = { ...recipe, notes: `<p>${long}</p><h2>Notatki</h2><p>Od babci</p>` };
  const answer = {
    name: 'Leczo z papryki', meal_types: [], effort: null, problem: null, ingredients: [],
    notes: '<p>Pokrój paprykę.</p><p>Duś 20 minut.</p><blockquote><p>Mieszaj.</p></blockquote><h2>Wskazówki</h2><p>Od babci</p>',
  };

  it('makes a tidy text out of what was typed, and gives it back', async () => {
    mockImport.mockResolvedValue(answer);
    await open(written);
    await press('arrange');
    expect(mockImport).toHaveBeenCalledWith({ text: `${long}\nNotatki\nOd babci` });
    expect([nameField().value, find('IngredientsEditor').rows.length]).toEqual(['Leczo', 1]);
    await save();
    expect(mockUpdate.mock.calls).toEqual([[{ id: 7, notes: answer.notes }]]);

    await open(written);
    await press('arrange');
    await act(async () => mockShowMessage.mock.lastCall[0].undo());
    expect(words()).toEqual([long, '# Notatki', 'Od babci']);
  });

  it('is there only for a text with something to put in order', async () => {
    const isOffered = () => app!.root.findAll(({ props }) => props.name === 'arrange').length > 0;
    await open(written);
    expect(isOffered()).toBe(true);
    await open({ ...recipe, notes: '<p>Pokrój paprykę.</p><p>Duś.</p>' });
    expect(isOffered()).toBe(false);
    await open({ ...recipe, ingredients: [], notes: '<p>papryka 4</p><p>Duś.</p>' });
    expect(isOffered()).toBe(true);
    await act(async () => { app = create(<RecipeForm imported={{ name: 'Leczo', ingredients: [], notes: written.notes }} />); });
    expect(isOffered()).toBe(false);
  });

  it('changes nothing when it has failed', async () => {
    await open(written);
    mockImport.mockResolvedValue({ ...answer, notes: null, problem: 'unavailable' });
    await press('arrange');
    expect(mockShowMessage).toHaveBeenLastCalledWith({ text: 'import_problem.unavailable' });
    const lost = new Error();
    mockImport.mockRejectedValue(lost);
    await press('arrange');
    expect(mockShowMessage).toHaveBeenLastCalledWith({ error: lost });
    expect(words()).toEqual([long, '# Notatki', 'Od babci']);
  });
});

describe('pictures in the text', () => {
  const image = (key: number) => `<img src="${key}" width="30" height="20">`;
  const notes = `<p>Pokrój.</p>${image(1)}<p>Duś.</p>${image(2)}`;
  const shown = () => app!.root.findAllByType(TextPicture).map(({ props }) => props.source.uri);
  const removeFirst = () => act(async () => app!.root.findAll(({ props }) => props.accessibilityLabel === 'photo_delete' && props.onPress)[0]!.props.onPress());

  it('come from the page until the recipe is saved, and only those that are left are sent', async () => {
    await act(async () => { app = create(<RecipeForm imported={{ name: 'Leczo', ingredients: [], notes, pictures: ['https://a.pl/1.jpg', 'https://a.pl/2.jpg'] }} />); });
    expect(shown()).toEqual(['https://a.pl/1.jpg', 'https://a.pl/2.jpg']);
    await removeFirst();
    mockSavePictures.mockRejectedValue(new Error());
    await save();
    expect(mockCreate.mock.calls[0][0]).toMatchObject({ notes: `<p>Pokrój.</p><p>Duś.</p>${image(2)}` });
    expect(mockCreate.mock.calls[0][0]).not.toHaveProperty('pictures');
    expect(mockSavePictures).toHaveBeenCalledWith({ id: expect.any(Promise), pictures: [{ key: '2', uri: 'https://a.pl/2.jpg' }] });
    expect(mockShowMessage).toHaveBeenCalledWith(expect.objectContaining({ text: 'pictures_failed' }));
  });

  it('stay in a saved recipe, also when its text is arranged', async () => {
    mockImport.mockResolvedValue({ name: null, meal_types: [], effort: null, problem: null, ingredients: [], notes: `<p>Pokrój.</p>${image(1)}<p>Duś.</p>` });
    await open({ ...recipe, ingredients: [], notes });
    expect(shown()).toEqual(['7/1', '7/2']);
    await press('arrange');
    expect(mockImport).toHaveBeenCalledWith({ text: 'Pokrój.\n<img 1 30x20>\nDuś.\n<img 2 30x20>' });
    expect(shown()).toEqual(['7/1', '7/2']);
    await write('Leczo babci');
    await save();
    expect(mockUpdate.mock.calls).toEqual([[{ id: 7, name: 'Leczo babci' }]]);
    expect(mockSavePictures).not.toHaveBeenCalled();
  });
});

it('has the old editor for notes that plain paragraphs cannot show', async () => {
  await open({ ...recipe, notes: '<p>Duś <b>powoli</b>.</p>' });
  expect(find('NotesEditor').initialHtml).toBe('<p>Duś <b>powoli</b>.</p>');
  expect(parts()).toHaveLength(0);
  // It reports its own way of writing the same text before anybody touches it.
  await act(async () => find('NotesEditor').onChange('<html><p>Duś <b>powoli</b>.</p></html>'));
  await save();
  expect(mockUpdate).not.toHaveBeenCalled();
});

it('takes what was still being written as an ingredient', async () => {
  await open();
  await write('Leczo');
  await act(async () => find('IngredientsEditor').onWrite('papryka 4'));
  await save();
  expect(mockCreate.mock.calls[0][0].ingredients).toEqual([{ name: 'Papryka', label: null, quantity: 4, unit: 'szt.' }]);
});

it('gives back a deleted photo until it is saved', async () => {
  await open({ ...recipe, photo_id: 3 });
  await act(async () => find('TopButton').onPress());
  await act(async () => sheet('OptionRows').options.at(-1).onPress());
  expect(app!.root.findAllByType('RecipePhoto' as never)).toHaveLength(0);
  await act(async () => mockShowMessage.mock.calls[0][0].undo());
  expect(find('RecipePhoto').recipe.photo_id).toBe(3);
  await save();
  expect(mockDeletePhoto).not.toHaveBeenCalled();
});

const closeForm = () => act(async () => find('CloseButton').onPress());
const asked = () => getDefaultStore().get(askedAtom);
const answer = (text: string) => act(async () => asked()!.answers.find((one) => one.text === text)!.onPress!());

it('closes at once when nothing was changed', async () => {
  await open(recipe);
  await closeForm();
  expect(asked()).toBeNull();
  expect(mockRouter.back).toHaveBeenCalled();
});

it('asks before it closes with changes, and forgets them', async () => {
  await open(recipe);
  await write('Leczo babci');
  await closeForm();
  expect(mockRouter.back).not.toHaveBeenCalled();
  await answer('leaving.no');
  expect(mockRouter.back).toHaveBeenCalled();
  await open(recipe);
  expect(nameField().value).toBe('Leczo');
});

it('asks about an imported recipe too', async () => {
  await act(async () => { app = create(<RecipeForm imported={{ name: 'Leczo', ingredients: [], notes: 'Duś.' }} />); });
  expect([nameField().value, words()]).toEqual(['Leczo', ['Duś.']]);
  await closeForm();
  expect(asked()).toMatchObject({ title: 'new_save' });
});

it('can save the changes while closing', async () => {
  await open(recipe);
  await write('Leczo babci');
  await closeForm();
  await answer('leaving.yes');
  expect(mockUpdate).toHaveBeenCalled();
});

it('offers to save a new recipe only when it has a name', async () => {
  await open();
  await remind('Wyjmij mięso');
  await closeForm();
  expect(asked()).toMatchObject({ title: 'new_discard' });
  expect(asked()!.answers.map(({ kind }) => kind)).toEqual(['cancel', 'destructive']);
});

it('deletes the recipe and closes also its page', async () => {
  await open(recipe);
  await press('delete');
  expect(mockRouter.dismiss).toHaveBeenCalledWith(2);
  expect(mockRemove).toHaveBeenCalledWith(recipe);
});

it('stays until the recipe is saved, but nobody has to wait for its photo', async () => {
  let answer = (_: object) => {};
  mockCreate.mockReturnValue(new Promise((done) => { answer = done; }));
  mockSavePhoto.mockReturnValue(new Promise(() => {}));
  await open();
  await write('Leczo');
  await addPhoto();
  await save();
  await act(async () => find('CloseButton').onPress());
  expect(mockRouter.back).not.toHaveBeenCalled();
  await act(async () => answer({ id: 7 }));
  // Two quick touches go back once, also when the first was in the test before.
  jest.spyOn(Date, 'now').mockReturnValue(Date.now() + 1000);
  await act(async () => find('CloseButton').onPress());
  expect(mockRouter.back).toHaveBeenCalledTimes(1);
});
