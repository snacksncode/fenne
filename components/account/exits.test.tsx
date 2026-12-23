import { Alert } from 'react-native';
import { act, create, type ReactTestRenderer } from 'react-test-renderer';
import type { HouseholdDTO, MeDTO } from '@/data/account';
import { ApiError, SessionChangedError } from '@/lib/errors';
import { AisleOrder } from './aisle-order';
import { HouseholdSettings } from './household';
import { PersonExits } from './person';

const mockShowMessage = jest.fn();
const mockDelete = jest.fn();
const mockLeave = jest.fn();
const mockRefetch = jest.fn();
let mockHousehold: object;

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
  useLogOut: () => mockSend(() => null)(),
  useNewJoinCode: () => mockSend(() => null)(),
  useUpdateFamily: () => mockSend(() => null)(),
  useJoinFamily: () => ({}),
  useFamily: () => mockHousehold,
  useMe: () => ({ data: { id: 1, name: 'Ola' } }),
}));
jest.mock('@/data/products', () => ({ useCatalog: () => ({ data: { dzialy: [] } }) }));
jest.mock('@/hooks/use-aisles', () => ({ useAisles: () => [] }));
jest.mock('@/lib/message', () => ({ showMessage: (message: object) => mockShowMessage(message), showError: jest.fn() }));
jest.mock('@/lib/haptics', () => ({ haptics: {} }));
jest.mock('@/lib/sheet-context', () => ({ useSheets: () => ({ present: jest.fn() }), useSheetSession: jest.fn() }));
jest.mock('react-native-reanimated', () => ({ __esModule: true, default: { ScrollView: 'ScrollView' }, useAnimatedRef: () => null }));
jest.mock('react-native-sortables', () => ({ __esModule: true, default: { Grid: 'Grid' } }));
jest.mock('@/components/native/aisle-tile', () => ({ AisleTile: 'AisleTile' }));
jest.mock('@/components/native/drag-handle', () => ({ DragHandle: 'DragHandle' }));
jest.mock('@/components/native/page', () => ({ PageTitle: 'PageTitle' }));
jest.mock('@/components/native/row', () => ({ Row: 'Row' }));
jest.mock('@/components/native/section', () => ({ Section: 'Section', Placed: 'Placed' }));
jest.mock('@/components/native/skeleton', () => ({ SkeletonRows: 'SkeletonRows' }));
jest.mock('@/components/native/states', () => ({ Pending: 'Pending' }));
jest.mock('@/components/native/button', () => ({ Button: 'Button' }));

const household = { id: 1, join_code: 'ABCDEFGH', members: [{ id: 1, name: 'Ola' }, { id: 2, name: 'Jan' }] } as HouseholdDTO;
const loaded = { data: household, fetchStatus: 'idle', errorUpdateCount: 0, refetch: mockRefetch };
const me = { id: 1, name: 'Ola', email: 'ola@example.com' } as MeDTO;
let screen: ReactTestRenderer;
const draw = (element: React.ReactElement) => act(() => { screen = create(element); });
const row = (name: string) => screen.root.findAllByType('Row' as never).find(({ props }) => props.name === name)?.props;
const settle = () => act(() => new Promise<void>((resolve) => setTimeout(resolve, 10)));
const agree = (name: string) => {
  const alert = jest.spyOn(Alert, 'alert').mockClear().mockImplementation(() => {});
  act(() => row(name)!.onPress());
  act(() => alert.mock.calls[0][2]!.find(({ style }) => style === 'destructive')!.onPress!());
};

beforeEach(() => {
  [mockDelete, mockLeave, mockShowMessage, mockRefetch].forEach((mock) => mock.mockReset());
  mockHousehold = loaded;
});
afterEach(() => act(() => screen.unmount()));

test.each([
  ['delete_account', mockDelete, () => <PersonExits me={me} />, 'not_deleted'],
  ['leave', mockLeave, () => <HouseholdSettings />, 'not_left'],
])('%s waits for the server and says when it failed, also after leaving the screen', async (name, send, element, words) => {
  let fail!: (error: Error) => void;
  send.mockReturnValue(new Promise((_, reject) => { fail = reject; }));
  draw(element());
  agree(name);
  await settle();
  expect(send).toHaveBeenCalledTimes(1);
  // Still there, busy and deaf.
  expect(row(name)).toMatchObject({ onPress: undefined, trailing: expect.anything() });
  act(() => screen.unmount());
  fail(new ApiError(500, {}));
  await settle();
  expect(mockShowMessage).toHaveBeenCalledWith(expect.objectContaining({ text: expect.stringContaining(words) }));
});

test('a deleted account whose answer was lost does not say that it failed', async () => {
  mockDelete.mockRejectedValue(new SessionChangedError());
  draw(<PersonExits me={me} />);
  agree('delete_account');
  await settle();
  expect(mockShowMessage).not.toHaveBeenCalled();
});

test('leaving without an answer asks where the person lives now', async () => {
  mockLeave.mockRejectedValue(new TypeError('Network request failed'));
  draw(<HouseholdSettings />);
  agree('leave');
  await settle();
  expect(mockRefetch).toHaveBeenCalledTimes(1);
});

test('without the household one can sign out, but deleting first has to know what else would go', () => {
  mockHousehold = { ...loaded, data: undefined, errorUpdateCount: 1 };
  draw(<PersonExits />);
  expect(row('log_out')!.onPress).toBeDefined();
  expect(row('delete_account')).toMatchObject({ detail: 'touch_to_retry' });
  act(() => row('delete_account')!.onPress());
  expect(mockRefetch).toHaveBeenCalledTimes(1);
  expect(mockDelete).not.toHaveBeenCalled();
});

test('the order of aisles cannot be changed before the saved one is known', () => {
  mockHousehold = { ...loaded, data: undefined, fetchStatus: 'fetching' };
  draw(<AisleOrder scroll={{}} />);
  expect(screen.root.findAllByType('Grid' as never)).toHaveLength(0);
  expect(screen.root.findAllByType('Pending' as never)).toHaveLength(1);
});
