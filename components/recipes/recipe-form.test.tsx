import AsyncStorage from '@react-native-async-storage/async-storage';
import { act, create, type ReactTestRenderer } from 'react-test-renderer';
import type { RecipeDTO } from '@/data/recipes';
import { RecipeForm } from './recipe-form';

const mockCreate = jest.fn();
const mockUpdate = jest.fn();
const mockSavePhoto = jest.fn();
const mockChoosePhoto = jest.fn();
const mockShowMessage = jest.fn();
const mockRouter = { back: jest.fn(), dismissTo: jest.fn(), push: jest.fn() };
let mockPrevious = 'recipe/[id]';

jest.mock('react-i18next', () => ({ useTranslation: () => ({ t: (key: string) => key }) }));
jest.mock('expo-router', () => ({
  useRouter: () => mockRouter,
  useNavigation: () => ({ isFocused: () => true, getState: () => ({ routes: [{ name: mockPrevious }, { name: 'form' }] }) }),
}));
jest.mock('@tanstack/react-query', () => ({ usePrefetchQuery: () => {} }));
jest.mock('@/data/account', () => ({ useMe: () => ({ data: { id: 1 } }), useFamily: () => ({ data: { id: 10 } }) }));
jest.mock('@/data/meals', () => ({ CATEGORIES: [] }));
jest.mock('@/data/products', () => ({}));
jest.mock('@/data/recipes', () => ({
  useCreateRecipe: () => ({ mutateAsync: mockCreate }),
  useUpdateRecipe: () => ({ mutateAsync: mockUpdate }),
}));
jest.mock('@/query-client', () => ({ queryClient: { getQueryData: () => undefined } }));
jest.mock('@/hooks/use-styles', () => ({ useColors: () => ({}), createStyles: () => () => ({}) }));
jest.mock('@/hooks/use-delayed', () => ({ useDelayed: (isOn: boolean) => isOn }));
jest.mock('@/i18n/error-messages', () => ({ errorMessage: () => 'why' }));
jest.mock('@/lib/haptics', () => ({ haptics: { refuse: () => {} } }));
jest.mock('@/lib/message', () => ({ hideMessage: () => {}, showMessage: (message: object) => mockShowMessage(message) }));
jest.mock('@/lib/sheet-context', () => ({ useSheets: () => ({}) }));
jest.mock('@/components/recipes/use-photo', () => ({ useChoosePhoto: () => mockChoosePhoto, useSavePhoto: () => mockSavePhoto }));
jest.mock('@/components/recipes/use-remove-recipe', () => ({ useRemoveRecipe: () => jest.fn() }));
jest.mock('@/components/recipes/ingredients-editor', () => ({ IngredientsEditor: 'IngredientsEditor' }));
jest.mock('@/components/recipes/notes-editor', () => ({ NotesEditor: 'NotesEditor', NotesToolbar: 'NotesToolbar' }));
jest.mock('@/components/recipes/photo-field', () => ({ PhotoField: 'PhotoField' }));
jest.mock('@/components/recipes/problem', () => ({ Problem: 'Problem' }));
jest.mock('@/components/native/form-page', () => ({ FormPage: 'FormPage' }));
jest.mock('@/components/native/field', () => ({ Field: 'Field' }));
jest.mock('@/components/native/pills', () => ({ Pills: 'Pills' }));
jest.mock('@/components/native/row', () => ({ Row: 'Row' }));
jest.mock('@/components/native/section', () => ({ Placed: 'Placed', Section: 'Section', SectionHeader: 'SectionHeader' }));
jest.mock('@/components/native/switch-row', () => ({ SwitchRow: 'SwitchRow' }));
jest.mock('@/components/native/system-icon', () => ({ SystemIcon: 'SystemIcon' }));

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
const nameField = () => app!.root.findAll((node) => node.props.accessibilityLabel === 'name')[0]!.props;
const write = (name: string) => act(async () => nameField().onChangeText(name));
const save = () => act(async () => { find('FormPage').save.onPress(); });
const remind = (text: string) => act(async () => find('Field').onChangeText(text));

beforeEach(async () => {
  jest.clearAllMocks();
  mockCreate.mockReset().mockResolvedValue({ id: 7 });
  mockUpdate.mockReset().mockResolvedValue({ id: 7 });
  mockSavePhoto.mockReset().mockResolvedValue(undefined);
  mockPrevious = 'recipe/[id]';
  await AsyncStorage.clear();
});

it('does not overwrite what somebody else has changed, also when the draft was left before that', async () => {
  await open(recipe);
  await remind('Wyjmij mięso');
  await open({ ...recipe, name: 'Leczo babci', effort: 'long' });
  expect(nameField().value).toBe('Leczo babci');
  await save();
  expect(mockUpdate.mock.calls).toEqual([[{ id: 7, reminder_text: 'Wyjmij mięso' }]]);
});

const addPhoto = async () => {
  mockChoosePhoto.mockResolvedValue('file://a.jpg');
  const [pills] = app!.root.findAllByType('Pills' as never);
  await act(async () => pills!.props.pills[0].onPress());
};

it('forgets the draft after saving, also when a change comes after that', async () => {
  mockSavePhoto.mockReturnValue(new Promise(() => {}));
  await open();
  await write('Leczo');
  await addPhoto();
  await save();
  expect(find('PhotoField').isSending).toBe(true);
  await remind('Późna zmiana');
  await open();
  expect(nameField().value).toBe('');
});

it('saves the recipe and leaves also when the photo has failed', async () => {
  mockPrevious = '(tabs)';
  mockSavePhoto.mockRejectedValue(new TypeError('Network request failed'));
  await open();
  await write('Leczo');
  await addPhoto();
  await save();
  expect(mockShowMessage).toHaveBeenCalledWith({ text: 'photo_failed', path: '/recipe/7', stays: true });
  expect(mockRouter.dismissTo).toHaveBeenCalledWith({ pathname: '/recipe/[id]', params: { id: 7 } });
  await open();
  expect(nameField().value).toBe('');
});

it('says that the name is missing instead of doing nothing', async () => {
  await open();
  expect(find('FormPage').save.isDisabled).toBe(true);
  await open(recipe);
  await write(' ');
  await save();
  expect(find('Problem').children).toBe('name_missing');
  expect(mockUpdate).not.toHaveBeenCalled();
  await write('Lecso');
  expect(app!.root.findAllByType('Problem' as never)).toHaveLength(0);
});

it('keeps everything after a failure and says so until the screen is left', async () => {
  mockCreate.mockRejectedValueOnce(new TypeError('Network request failed'));
  await open();
  await write('Leczo');
  await save();
  expect(mockShowMessage).toHaveBeenCalledWith({ text: 'save_failed why', isOffline: true, stays: true });
  expect(find('FormPage').save).toMatchObject({ isSaving: false, isDisabled: false });

  await open();
  expect(nameField().value).toBe('Leczo');
  await save();
  expect(mockCreate.mock.calls[1]).toEqual(mockCreate.mock.calls[0]);
});

it('sends once when the check is touched twice', async () => {
  mockCreate.mockReturnValue(new Promise(() => {}));
  await open();
  await write('Leczo');
  await act(async () => {
    find('FormPage').save.onPress();
    find('FormPage').save.onPress();
  });
  expect(mockCreate).toHaveBeenCalledTimes(1);
  expect(find('FormPage').save.isSaving).toBe(true);
});
