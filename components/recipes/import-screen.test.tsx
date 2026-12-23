import { act, create, type ReactTestRenderer } from 'react-test-renderer';
import ImportRecipeScreen from '@/app/(app)/import';
import type { RecipeDraft } from '@/lib/recipe-draft';

const mockImport = jest.fn();
const mockSave = jest.fn();
const mockDismissTo = jest.fn();
const mockForget = jest.fn();
let mockSaved: RecipeDraft | null = null;
let mockShared: { text: string } | null = null;

jest.mock('react-i18next', () => ({ useTranslation: () => ({ t: (key: string) => key }) }));
jest.mock('expo-router', () => ({ Stack: { Screen: 'Screen' }, useRouter: () => ({ dismissTo: mockDismissTo, back: () => {} }) }));
jest.mock('react-native-keyboard-controller', () => ({ useKeyboardState: () => 0 }));
jest.mock('react-native-safe-area-context', () => ({ useSafeAreaInsets: () => ({ bottom: 0 }) }));
jest.mock('@/data/account', () => ({ useMe: () => ({}), useFamily: () => ({}) }));
jest.mock('@/data/recipes', () => ({ useImportRecipe: () => ({ mutateAsync: mockImport, isPending: false }) }));
jest.mock('@/hooks/use-styles', () => ({ useColors: () => ({}), createStyles: () => () => ({}) }));
jest.mock('@/lib/haptics', () => ({ haptics: { refuse: () => {}, tap: () => {} } }));
jest.mock('@/lib/shared', () => ({ useSharedText: () => mockShared, forgetShared: () => mockForget() }));
jest.mock('@/lib/recipe-draft', () => ({
  ...jest.requireActual('@/lib/recipe-draft'),
  useRecipeDraft: () => ({ saved: mockSaved, save: mockSave }),
}));
jest.mock('@/components/native/button', () => ({ Button: 'Button' }));
jest.mock('@/components/native/sheet-header', () => ({ SheetHeader: 'SheetHeader' }));
jest.mock('@/components/native/states', () => ({ Failed: 'Failed' }));
jest.mock('@/components/native/text', () => ({ Text: 'Text' }));
jest.mock('@/components/native/touch', () => ({ Touch: 'Touch' }));
jest.mock('@/components/recipes/problem', () => ({ Problem: 'Problem' }));

const LINK = 'https://example.com/leczo';
const IMPORTED = { name: 'Leczo', photo_url: null, source_url: LINK, notes: null, ingredients: [], problem: null };

let app: ReactTestRenderer | undefined;
const open = async () => {
  act(() => { app = create(<ImportRecipeScreen />); });
  await act(() => new Promise<void>((done) => setTimeout(done, 5)));
};
const all = (type: string) => app!.root.findAllByType(type as never).map(({ props }) => props);
const field = () => app!.root.findAll((node) => node.props.accessibilityLabel === 'import_example')[0]!.props;
const press = (title: string) => act(async () => all('Button').find((button) => button.title === title)!.onPress());
const paste = async (text: string) => {
  await act(async () => field().onChangeText(text));
  await press('import_read');
};

beforeEach(() => {
  act(() => app?.unmount());
  jest.clearAllMocks();
  mockImport.mockReset().mockResolvedValue(IMPORTED);
  mockSaved = null;
  mockShared = null;
});

it('keeps the link after a failure, tries again and lets write by hand', async () => {
  mockImport.mockRejectedValue(new TypeError('Network request failed'));
  await open();
  await paste(LINK);
  expect(field().value).toBe(LINK);
  await act(async () => all('Failed')[0]!.onRetry());
  expect(mockImport).toHaveBeenCalledTimes(2);

  act(() => all('Touch')[0]!.onPress());
  expect(mockSave).toHaveBeenCalledWith({ name: '', ingredients: [], source_url: LINK });
  expect(mockDismissTo).toHaveBeenCalledWith({ pathname: '/new-recipe', params: { imported: expect.any(Number) } });
});

it('takes a text that could not be read to the preparation, with the name written before', async () => {
  mockSaved = { name: 'Leczo', ingredients: [] };
  mockImport.mockResolvedValue({ ...IMPORTED, name: null, source_url: null, problem: 'no_recipe' });
  await open();
  await paste('4 papryki\nPodsmaż.\nPodaj.');
  expect(all('Problem')[0]!.children).toBe('import_problem.no_recipe');
  act(() => all('Touch')[0]!.onPress());
  expect(mockSave).toHaveBeenCalledWith({ name: 'Leczo', ingredients: [], notes: '<p>4 papryki</p><p>Podsmaż.</p><p>Podaj.</p>' });
});

it('reads a shared link at once', async () => {
  mockShared = { text: LINK };
  await open();
  expect(mockForget).toHaveBeenCalled();
  expect(mockImport).toHaveBeenCalledWith({ url: LINK });
  expect(mockSave).toHaveBeenCalledWith(expect.objectContaining({ name: 'Leczo' }));
});

it('asks before a shared link replaces an unsaved recipe', async () => {
  mockSaved = { name: 'Bigos', ingredients: [], notes: '<p>Duś.</p>' };
  mockShared = { text: LINK };
  await open();
  expect(mockImport).not.toHaveBeenCalled();
  expect(all('Button').map(({ title }) => title)).toEqual(['import_finish', 'import_replace']);
  await press('import_replace');
  expect(mockSave).toHaveBeenCalledWith(expect.objectContaining({ name: 'Leczo' }));
});

it('does nothing when it was closed before the answer', async () => {
  let answer = (_: object) => {};
  mockImport.mockReturnValue(new Promise((done) => { answer = done; }));
  await open();
  await paste(LINK);
  act(() => app!.unmount());
  await act(async () => answer(IMPORTED));
  expect(mockDismissTo).not.toHaveBeenCalled();
});
