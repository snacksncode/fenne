/// <reference types="jest" />
import { act, create, type ReactTestRenderer } from 'react-test-renderer';
import { PickSheet } from '@/components/menu/pick-sheet';

const mockAdd = jest.fn();
const mockDismiss = jest.fn();
jest.mock('@/components/menu/use-meal-changes', () => ({ useMealChanges: () => ({ add: mockAdd }) }));
jest.mock('@/lib/sheet-context', () => ({ useSheets: () => ({ dismiss: mockDismiss }) }));
jest.mock('@/components/menu/category-chips', () => ({ CategoryChips: () => null }));
jest.mock('@/components/menu/dish-choice', () => ({ DishChoice: 'DishChoice' }));
jest.mock('@/components/ui/button', () => ({ Button: () => null }));
jest.mock('@/components/ui/icon', () => ({ Icon: () => null }));
jest.mock('@/components/ui/sheet', () => ({ Sheet: ({ children }: any) => children }));
jest.mock('@/components/ui/states', () => ({ Pending: () => null }));
jest.mock('@/components/ui/text-field', () => ({ TextField: 'TextField' }));
jest.mock('@/data/meals', () => ({ useLikelyCategory: () => 'lunch', useSuggestedRecipes: () => [] }));
jest.mock('@/data/recipes', () => ({ useRecipes: () => ({ data: [] }) }));
jest.mock('@/hooks/use-today', () => ({ useToday: () => '2026-12-22' }));
jest.mock('react-i18next', () => ({
  useTranslation: () => ({ t: (key: string, { name }: { name?: string } = {}) => name ?? key, i18n: { language: 'pl' } }),
}));

let app: ReactTestRenderer;
const find = (type: string) => app.root.findByType(type as never).props;
const type = (text: string) => act(async () => find('TextField').onChangeText(text));
const pick = () => act(async () => find('DishChoice').onPick());

beforeEach(async () => {
  jest.clearAllMocks();
  await act(async () => {
    app = create(<PickSheet sheetId="meal-pick" data={{ date: '2026-12-24' }} />);
  });
});
afterEach(() => act(() => app.unmount()));

it('keeps what was typed when the server does not answer, and closes after a successful try', async () => {
  await type('Pizza u mamy');
  mockAdd.mockResolvedValueOnce(false);
  await pick();
  expect(mockDismiss).not.toHaveBeenCalled();
  expect(find('TextField').value).toBe('Pizza u mamy');

  mockAdd.mockResolvedValueOnce(true);
  await pick();
  expect(mockAdd).toHaveBeenLastCalledWith('Pizza u mamy', { date: '2026-12-24', category: 'lunch', recipe_id: null });
  expect(mockDismiss).toHaveBeenCalledTimes(1);
});

it('adds a meal once when touched twice', async () => {
  await type('Pizza u mamy');
  let save!: (isSaved: boolean) => void;
  mockAdd.mockReturnValue(new Promise((resolve) => (save = resolve)));
  await pick();
  await pick();
  await act(async () => save(true));
  expect(mockAdd).toHaveBeenCalledTimes(1);
});
