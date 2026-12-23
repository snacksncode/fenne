import { act, create, type ReactTestRenderer } from 'react-test-renderer';
import { MenuButton } from '@/components/recipes/menu-button';
import type { RecipeDTO } from '@/data/recipes';
import { haptics } from '@/lib/haptics';

const mockPresent = jest.fn();
jest.mock('react-i18next', () => ({ useTranslation: () => ({ t: (key: string) => key }) }));
jest.mock('@/lib/sheet-context', () => ({ useSheets: () => ({ present: mockPresent }) }));
jest.mock('@/lib/haptics', () => ({ haptics: { check: jest.fn() } }));
jest.mock('@/components/native/button', () => ({ Button: 'Button' }));

let screen: ReactTestRenderer;
const button = () => screen.root.findByType('Button' as never).props;
const says = () => [button().symbol, button().title];
/** `result` is what the sheet with the days was closed with. */
const press = async (result?: true) => {
  mockPresent.mockResolvedValue(result);
  await act(async () => button().onPress());
};

beforeEach(() => {
  jest.useFakeTimers();
  jest.clearAllMocks();
  act(() => { screen = create(<MenuButton recipe={{ id: 1 } as RecipeDTO} variant="glass" />); });
});
afterEach(() => {
  act(() => screen.unmount());
  jest.useRealTimers();
});

it('says for a moment that the recipe is in the Menu', async () => {
  expect(says()).toEqual([undefined, 'to_menu']);
  await press(true);
  expect(says()).toEqual(['check', 'in_menu']);
  expect(haptics.check).toHaveBeenCalledTimes(1);
  act(() => jest.advanceTimersByTime(3000));
  expect(says()).toEqual([undefined, 'to_menu']);
});

it('says nothing when no day was chosen', async () => {
  await press();
  expect(says()).toEqual([undefined, 'to_menu']);
  expect(haptics.check).not.toHaveBeenCalled();
});
