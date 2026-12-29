import { act, create, type ReactTestRenderer } from 'react-test-renderer';
import { NotificationQuestion } from './notification-question';

let mockSession: { revision: number };
let mockPermission: { granted: boolean; canAskAgain: boolean };
let mockMembers: object[];
let mockRecipes: { reminder_text: string | null }[];
const mockAllow = jest.fn();
const mockSaved = new Map<string, string>();

jest.mock('expo-secure-store', () => ({
  getItem: (key: string) => mockSaved.get(key) ?? null,
  setItem: (key: string, value: string) => mockSaved.set(key, value),
}));
jest.mock('react-i18next', () => ({ useTranslation: () => ({ t: (key: string) => key }) }));
jest.mock('@/hooks/use-session', () => ({ useSession: () => mockSession }));
jest.mock('@/data/account', () => ({ useFamily: () => ({ data: { members: mockMembers } }) }));
jest.mock('@/data/recipes', () => ({ useRecipes: () => ({ data: mockRecipes }) }));
jest.mock('@/hooks/use-notifications', () => ({
  useNotificationPermission: () => ({ data: mockPermission }),
  useAllowNotifications: () => mockAllow,
}));
jest.mock('@/components/native/glass', () => ({ Glass: 'Glass' }));
jest.mock('@/components/native/text', () => ({ Text: 'Text' }));
jest.mock('@/components/native/touch', () => ({ Touch: 'Touch' }));

beforeEach(() => {
  mockSession = { revision: 0 };
  mockPermission = { granted: false, canAskAgain: true };
  mockMembers = [{}, {}];
  mockRecipes = [{ reminder_text: null }];
  mockAllow.mockClear();
  mockSaved.clear();
});

let screen: ReactTestRenderer;
const question = () => {
  act(() => {
    screen = create(<NotificationQuestion />);
  });
  return screen.root.findAllByType('Text' as never)[0]?.props.children ?? null;
};

test('asks when there is something to tell about', () => {
  expect(question()).toBe('notify_list_question');
  mockMembers = [{}];
  mockRecipes = [{ reminder_text: 'Wyjmij mięso' }];
  expect(question()).toBe('notify_meal_question');
});

test('does not ask without a reason, just after logging in or when the system would not', () => {
  mockSession = { revision: 1 };
  expect(question()).toBeNull();
  mockSession = { revision: 0 };
  mockMembers = [{}];
  expect(question()).toBeNull();
  mockMembers = [{}, {}];
  mockPermission = { granted: true, canAskAgain: true };
  expect(question()).toBeNull();
  mockPermission = { granted: false, canAskAgain: false };
  expect(question()).toBeNull();
});

test('asks only once', () => {
  question();
  act(() => screen.root.findByProps({ accessibilityLabel: 'no' }).props.onPress());
  expect(screen.toJSON()).toBeNull();
  expect(question()).toBeNull();
  expect(mockAllow).not.toHaveBeenCalled();
});
