import { getDefaultStore } from 'jotai';
import { act, create, type ReactTestRenderer } from 'react-test-renderer';
import AislesScreen from '@/app/(app)/aisles';
import AccountScreen from '@/app/(app)/settings/account';
import HouseholdScreen from '@/app/(app)/settings/household';
import type { HouseholdDTO } from '@/data/account';
import { askedAtom } from '@/lib/ask';
import { ApiError, SessionChangedError } from '@/lib/errors';

const mockShowMessage = jest.fn();
const mockDelete = jest.fn();
const mockLeave = jest.fn();
const mockRefetch = jest.fn();
const mockRemove = jest.fn();
let mockHousehold: object;
let mockMe: object;

jest.mock('react-i18next', () => ({ useTranslation: () => ({ t: (key: string | string[]) => [key].flat()[0], i18n: { language: 'pl' } }) }));
const mockSend = (send: () => unknown) => () =>
  jest.requireActual('@tanstack/react-query').useMutation({ mutationFn: send, networkMode: 'always' }, mockClient());
let mockQueryClient: object | undefined;
const mockClient = () =>
  (mockQueryClient ??= new (jest.requireActual('@tanstack/react-query').QueryClient)({ defaultOptions: { mutations: { gcTime: Infinity } } }));
jest.mock('@/data/account', () => ({
  deviceTimezone: () => 'Europe/Warsaw',
  useDeleteAccount: () => mockSend(mockDelete)(),
  useLeaveFamily: () => mockSend(mockLeave)(),
  useRemoveMember: () => ({ mutateAsync: mockRemove }),
  useLogOut: () => mockSend(() => null)(),
  useNewJoinCode: () => mockSend(() => null)(),
  useUpdateFamily: () => mockSend(() => null)(),
  useJoinFamily: () => ({}),
  useFamily: () => mockHousehold,
  useMe: () => mockMe,
}));
jest.mock('@/data/products', () => ({ useCatalog: () => ({ data: { dzialy: [] } }) }));
jest.mock('@/hooks/use-aisles', () => ({ useAreAislesKnown: () => true, useAisles: () => [] }));
jest.mock('@/lib/message', () => ({
  showMessage: (message: object) => mockShowMessage(message),
  showError: (error: Error, t: never, { what }: { what?: string } = {}) =>
    mockShowMessage({ text: [what, jest.requireActual('@/i18n/error-messages').errorMessage(error, t)].filter(Boolean).join(' ') }),
}));
jest.mock('@/lib/haptics', () => ({ haptics: {} }));
jest.mock('@/lib/sheets', () => ({ openSheet: jest.fn(), closeSheets: jest.fn() }));
jest.mock('react-native-gesture-handler', () => ({}));
jest.mock('@/date-tools', () => ({ formatTimezone: (zone: string) => zone }));
jest.mock('@/components/account/ticket', () => ({ Ticket: 'Ticket' }));
jest.mock('@/components/native/states', () => ({ Pending: 'Pending' }));
jest.mock('@/components/native/text', () => ({ Text: 'Text' }));
jest.mock('@/components/ui/aisle-icon', () => ({}));
jest.mock('@/components/account/aisle-order', () => ({ AisleOrder: 'AisleOrder' }));
jest.mock('@/components/ui/footer', () => ({ Footer: 'Footer' }));
jest.mock('@/components/ui/dropdown', () => ({ Dropdown: 'Dropdown' }));
jest.mock('@/components/ui/options', () => ({ BigButton: 'BigButton' }));
jest.mock('@/components/ui/page', () => ({ Page: 'Page' }));
jest.mock('@/components/ui/rows', () => ({ Row: 'Row', Card: 'Card', Avatar: 'Avatar' }));
jest.mock('@/components/ui/sheet', () => ({ BottomSheet: 'BottomSheet' }));

const household = { id: 1, join_code: 'ABCDEFGH', members: [{ id: 1, name: 'Ola' }, { id: 2, name: 'Jan' }] } as HouseholdDTO;
const loaded = { data: household, fetchStatus: 'idle', errorUpdateCount: 0, refetch: mockRefetch };
let screen: ReactTestRenderer;
const draw = (element: React.ReactElement) => act(() => { screen = create(element); });
const row = (name: string) => screen.root.findAllByType('Row' as never).find(({ props }) => props.name === name)?.props;
const settle = () => act(() => new Promise<void>((resolve) => setTimeout(resolve, 10)));
const agree = (name: string) => {
  act(() => row(name)!.onPress());
  act(() => getDefaultStore().get(askedAtom)!.answers.find(({ kind }) => kind === 'destructive')!.onPress!());
};

beforeEach(() => {
  [mockDelete, mockLeave, mockShowMessage, mockRefetch].forEach((mock) => mock.mockReset());
  mockHousehold = loaded;
  mockMe = { data: { id: 1, name: 'Ola', email: 'ola@example.com' } };
});
afterEach(() => act(() => screen.unmount()));

test.each([
  ['delete_account', mockDelete, () => <AccountScreen />, 'not_deleted'],
  ['leave', mockLeave, () => <HouseholdScreen />, 'not_left'],
])('%s waits for the server and says when it failed, also after leaving the screen', async (name, send, element, words) => {
  let fail!: (error: Error) => void;
  send.mockReturnValue(new Promise((_, reject) => { fail = reject; }));
  draw(element());
  agree(name);
  await settle();
  expect(send).toHaveBeenCalledTimes(1);
  // Still there, busy.
  expect(row(name)).toMatchObject({ isBusy: true });
  act(() => screen.unmount());
  fail(new ApiError(500, {}));
  await settle();
  expect(mockShowMessage).toHaveBeenCalledWith(expect.objectContaining({ text: expect.stringContaining(words) }));
});

test('a deleted account whose answer was lost does not say that it failed', async () => {
  mockDelete.mockRejectedValue(new SessionChangedError());
  draw(<AccountScreen />);
  agree('delete_account');
  await settle();
  expect(mockShowMessage).not.toHaveBeenCalled();
});

test('leaving without an answer asks where the person lives now', async () => {
  mockLeave.mockRejectedValue(new TypeError('Network request failed'));
  draw(<HouseholdScreen />);
  agree('leave');
  await settle();
  expect(mockRefetch).toHaveBeenCalledTimes(1);
});

test('without the household one can sign out, but deleting first has to know what else would go', () => {
  mockHousehold = { ...loaded, data: undefined, errorUpdateCount: 1 };
  mockMe = { data: undefined, errorUpdateCount: 1 };
  draw(<AccountScreen />);
  expect(row('log_out')!.onPress).toBeDefined();
  expect(row('delete_account')).toMatchObject({ detail: 'touch_to_retry' });
  act(() => row('delete_account')!.onPress());
  expect(mockRefetch).toHaveBeenCalledTimes(1);
  expect(mockDelete).not.toHaveBeenCalled();
});

test('the order of aisles cannot be changed before the saved one is known', () => {
  mockHousehold = { ...loaded, data: undefined, fetchStatus: 'fetching' };
  draw(<AislesScreen />);
  expect(screen.root.findAllByType('ScrollView' as never)).toHaveLength(0);
  expect(screen.root.findAllByType('Pending' as never)).toHaveLength(1);
});

test('only the host can remove others', () => {
  const removals = () => screen.root.findAllByType('Dropdown' as never).flatMap(({ props }) => props.options as { name: string; onPress: () => void }[]);
  mockHousehold = { ...loaded, data: { ...household, host_id: 2 } };
  draw(<HouseholdScreen />);
  expect(removals()).toEqual([]);
  act(() => screen.unmount());

  mockHousehold = { ...loaded, data: { ...household, host_id: 1 } };
  draw(<HouseholdScreen />);
  act(() => removals()[0]!.onPress());
  expect(mockRemove).not.toHaveBeenCalled();
  act(() => getDefaultStore().get(askedAtom)!.answers.find(({ kind }) => kind === 'destructive')!.onPress!());
  expect(mockRemove).toHaveBeenCalledWith(2);
});

test('the last person has nobody to leave the household to', () => {
  mockHousehold = { ...loaded, data: { ...household, members: [{ id: 1, name: 'Ola' }] } };
  draw(<HouseholdScreen />);
  expect(row('leave')).toBeUndefined();
  expect(row('other_household')).toBeDefined();
});
