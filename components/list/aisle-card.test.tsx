/// <reference types="jest" />
import { act, create, type ReactTestRenderer } from 'react-test-renderer';
import ListScreen from '@/app/(app)/(tabs)/groceries/index';
import type { ListItemDTO } from '@/data/list';

let mockRows: ListItemDTO[];
const mockDrawn: string[] = [];
const mockCheck = jest.fn();
const mockRemove = jest.fn();
const mockScroll = { current: null };
jest.mock('react-i18next', () => ({ useTranslation: () => ({ t: (key: string) => key }) }));
jest.mock('expo-router', () => ({ useIsFocused: () => true }));
jest.mock('react-native-reanimated', () => ({ ...jest.requireActual('@/test/reanimated'), __esModule: true, useAnimatedRef: () => mockScroll }));
jest.mock('@/i18n/error-messages', () => ({ errorMessage: () => 'why' }));
jest.mock('@/components/account/email-question', () => ({ EmailQuestion: 'EmailQuestion', useAsksForEmail: () => false }));
jest.mock('@/components/account/notification-question', () => ({ NotificationQuestion: 'NotificationQuestion' }));
jest.mock('@/components/list/quantity', () => ({
  useRowQuantity: () => ({ id }: ListItemDTO) => {
    mockDrawn.push(id);
    return '1 kg';
  },
}));
jest.mock('@/components/list/list-skeleton', () => ({ ListSkeleton: 'ListSkeleton' }));
jest.mock('@/components/list/pack-question', () => ({ PackQuestion: 'PackQuestion' }));
jest.mock('@/components/list/waiting-sign', () => ({ WaitingSign: 'WaitingSign' }));
jest.mock('@/components/native/check', () => ({ Check: 'Check' }));
jest.mock('@/components/native/empty-tile', () => ({ DoneTile: 'DoneTile' }));
jest.mock('@/components/native/states', () => ({ Pending: 'Pending' }));
jest.mock('@/components/native/strike', () => ({ Strike: 'Strike' }));
jest.mock('@/components/native/touch', () => ({ Touch: 'Touch' }));
jest.mock('@/components/shopping/use-is-nothing-planned', () => ({ useIsNothingPlanned: () => false }));
jest.mock('@/components/ui/swipe', () => ({ Swipe: 'Swipe', swipeActionsOf: () => ({}), closeSwiped: () => {} }));
jest.mock('@/components/ui/pop-menu', () => ({ PopMenu: 'PopMenu' }));
jest.mock('@/components/ui/aisle-icon', () => ({ AisleIcon: 'AisleIcon' }));
jest.mock('@/components/ui/timers', () => ({ useTimersHeight: () => 0 }));
jest.mock('@/components/ui/bars', () => ({ Dock: 'Dock', DockButton: 'DockButton', FieldButton: 'FieldButton', useDockHeight: () => 150 }));
jest.mock('@/components/ui/empty', () => ({ Empty: 'Empty' }));
jest.mock('@/components/ui/options', () => ({ BigButton: 'BigButton' }));
jest.mock('@/components/ui/page', () => ({
  Notices: 'Notices', PageHeader: 'PageHeader', ProfileButton: 'ProfileButton', usePageScroll: () => ({}), usePagePull: () => ({}), usePageTop: () => 100,
}));
jest.mock('@/components/ui/pill', () => ({ Pill: 'Pill' }));
jest.mock('@/data/list', () => ({
  useList: () => ({ data: mockRows }), useListSeen: () => {}, useLastChecked: () => '', useClearBought: () => ({}),
  useIsLastToBuy: () => () => false, useCheck: () => mockCheck, useUncheck: () => () => {}, useRemoveFromList: () => mockRemove,
}));
jest.mock('@/data/products', () => ({ useCatalog: () => ({}) }));
jest.mock('@/hooks/use-aisles', () => ({ useAreAislesKnown: () => true, useAisles: () => [{ id: 'mieso', name: 'Mięso' }, { id: 'inne', name: 'Inne' }] }));
jest.mock('@/hooks/use-check-progress', () => ({ useCheckProgress: () => ({}) }));
jest.mock('@/hooks/use-delayed', () => ({ useDelayed: () => false }));
jest.mock('@/hooks/use-guide', () => ({ useGuide: () => null }));
jest.mock('@/hooks/use-today', () => ({ useToday: () => '2026-12-04' }));
jest.mock('@/lib/haptics', () => ({ haptics: { check: () => {} } }));
jest.mock('@/lib/navigation', () => ({ go: {}, openProduct: () => {}, useTabAgain: () => {} }));

const row = (id: number) =>
  ({ id: `r${id}`, label: null, product: { id, name: `Rzecz ${id}`, aisle: id % 2 ? 'mieso' : 'inne' }, checked_at: null, ask_pack: false, meals: [] }) as unknown as ListItemDTO;

it('draws only the ticked row again', () => {
  mockRows = Array.from({ length: 50 }, (_, id) => row(id));
  let app!: ReactTestRenderer;
  act(() => { app = create(<ListScreen />); });
  expect(mockDrawn).toHaveLength(50);

  mockDrawn.length = 0;
  mockRows = mockRows.map((one) => (one.id === 'r3' ? { ...one, checked_at: '2026-12-04T10:00:00Z' } : one));
  // A new element, as the query would make the screen draw itself.
  act(() => app.update(<ListScreen />));
  expect(mockDrawn).toEqual(['r3']);

  act(() => app.root.findAllByProps({ accessibilityRole: 'checkbox' })[0]!.props.onPress());
  expect(mockCheck).toHaveBeenCalledWith('r1');
  act(() => app.unmount());
});

it('takes a row off the List with a swipe', () => {
  mockRows = [row(1), { ...row(3), checked_at: '2026-12-04T10:00:00Z' }];
  let app!: ReactTestRenderer;
  act(() => { app = create(<ListScreen />); });
  const swipes = app.root.findAll(({ type }) => (type as unknown) === 'Swipe').map(({ props }) => props.right as { kind: string; onPress: () => void }[]);
  // What is bought can only be changed.
  expect(swipes.map((actions) => actions.map(({ kind }) => kind))).toEqual([['remove', 'other'], ['other']]);

  act(() => swipes[0]![0]!.onPress());
  expect(mockRemove).toHaveBeenCalledWith('r1');
  act(() => app.unmount());
});
