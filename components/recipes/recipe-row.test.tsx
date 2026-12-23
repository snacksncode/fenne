import { act, create, type ReactTestRenderer } from 'react-test-renderer';
import type { RowAction } from '@/components/native/row';
import { RecipeRow } from '@/components/recipes/recipe-row';
import type { RecipeDTO } from '@/data/recipes';

jest.mock('react-i18next', () => ({ useTranslation: () => ({ t: (key: string) => key }) }));
jest.mock('expo-router', () => ({ useRouter: () => ({ push: jest.fn() }) }));
jest.mock('@/lib/sheet-context', () => ({ useSheets: () => ({ present: jest.fn() }) }));
jest.mock('@/components/recipes/use-remove-recipe', () => ({ useRemoveRecipe: () => jest.fn() }));
jest.mock('@/components/recipes/dish-picture', () => ({ DishPicture: 'DishPicture' }));
jest.mock('@/components/native/text', () => ({ Text: 'Text' }));
jest.mock('@/components/native/row', () => ({ Row: 'Row' }));

const recipe = { id: 1, name: 'Naleśniki', photo_id: null } as RecipeDTO;
const actionsOf = (query?: string): RowAction[] => {
  let row!: ReactTestRenderer;
  act(() => { row = create(<RecipeRow recipe={recipe} query={query} />); });
  return row.root.findByType('Row' as never).props.actions;
};

// Drawing the swipes of all the results took seconds after every letter.
it('has no swipe among the results of a search, only the menu', () => {
  expect(actionsOf().map(({ isInSwipe }) => !!isInSwipe)).toEqual([true, false, true]);
  expect(actionsOf('nal').map(({ isInSwipe }) => !!isInSwipe)).toEqual([false, false, false]);
  expect(actionsOf('nal').map(({ label }) => label)).toEqual(['to_menu', 'change', 'remove']);
});
