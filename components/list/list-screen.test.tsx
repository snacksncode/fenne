/// <reference types="jest" />
import type { ReactNode } from 'react';
import { act, create, type ReactTestRenderer } from 'react-test-renderer';
import ListScreen from '@/app/(app)/(tabs)/groceries/index';
import { setArrived } from '@/components/list/arrived';
import type { ListItemDTO } from '@/data/list';

let mockRows: object[] | undefined;
let mockLast = '';
let mockIsNothingPlanned = false;
const mockClear = jest.fn();
const mockShopping = jest.fn();
const mockAdd = jest.fn();
const mockScrollTo = jest.fn();
const mockScroll = { current: null };
jest.mock('react-i18next', () => ({ useTranslation: () => ({ t: (key: string) => key }) }));
jest.mock('expo-router', () => ({ useIsFocused: () => true }));
jest.mock('react-native-reanimated', () => ({ ...jest.requireActual('@/test/reanimated'), __esModule: true, useAnimatedRef: () => mockScroll }));
jest.mock('@/i18n/error-messages', () => ({ errorMessage: () => 'why' }));
jest.mock('@/components/account/email-question', () => ({ EmailQuestion: 'EmailQuestion', useAsksForEmail: () => false }));
jest.mock('@/components/account/notification-question', () => ({ NotificationQuestion: 'NotificationQuestion' }));
jest.mock('@/components/list/aisle-card', () => ({ AisleCard: 'AisleCard', CARD_HEAD: 58, LEAVING: 380 }));
jest.mock('@/components/list/list-skeleton', () => ({ ListSkeleton: 'ListSkeleton' }));
jest.mock('@/components/list/pack-question', () => ({ PackQuestion: 'PackQuestion' }));
jest.mock('@/components/list/waiting-sign', () => ({ WaitingSign: 'WaitingSign' }));
jest.mock('@/components/native/empty-tile', () => ({ DoneTile: 'DoneTile' }));
jest.mock('@/components/native/states', () => ({ Pending: 'Pending' }));
jest.mock('@/components/native/touch', () => ({ Touch: 'Touch' }));
jest.mock('@/components/shopping/use-is-nothing-planned', () => ({ useIsNothingPlanned: () => mockIsNothingPlanned }));
jest.mock('@/components/ui/swipe', () => ({ Swipe: 'Swipe', swipeActionsOf: () => ({}), closeSwiped: () => {} }));
jest.mock('@/components/ui/timers', () => ({ useTimersHeight: () => 0 }));
jest.mock('@/components/ui/bars', () => ({ Dock: 'Dock', DockButton: 'DockButton', FieldButton: 'FieldButton', useDockHeight: () => 150 }));
type EmptyProps = { children: ReactNode };
jest.mock('@/components/ui/empty', () => ({ Empty: ({ children }: EmptyProps) => children }));
jest.mock('@/components/ui/options', () => ({ BigButton: 'BigButton' }));
jest.mock('@/components/ui/page', () => ({
  Notices: 'Notices', PageHeader: 'PageHeader', ProfileButton: 'ProfileButton', usePageScroll: () => ({}), usePagePull: () => ({}), usePageTop: () => 100,
}));
jest.mock('@/components/ui/pop-menu', () => ({ PopMenu: 'PopMenu' }));
jest.mock('@/data/list', () => ({
  useList: () => ({ data: mockRows }), useListSeen: () => {}, useLastChecked: () => mockLast, useClearBought: () => mockClear,
}));
jest.mock('@/data/products', () => ({ useCatalog: () => ({}) }));
jest.mock('@/hooks/use-aisles', () => ({ useAreAislesKnown: () => true, useAisles: () => [{ id: 'mieso', name: 'Mięso' }, { id: 'inne', name: 'Inne' }] }));
jest.mock('@/hooks/use-delayed', () => ({ useDelayed: () => false }));
jest.mock('@/hooks/use-guide', () => ({ useGuide: () => null }));
jest.mock('@/hooks/use-today', () => ({ useToday: () => '2026-12-04' }));
const mockMessage = jest.fn();
const mockGoToTab = jest.fn();
jest.mock('@/lib/message', () => ({ showMessage: (message: object) => mockMessage(message) }));
jest.mock('@/lib/navigation', () => ({ goToTab: (tab: string) => mockGoToTab(tab), go: { shopping: () => mockShopping(), addItem: (where: string) => mockAdd(where) }, useTabAgain: () => {} }));

const row = (id: number, changes: object = {}) => ({ id: `r${id}`, product: { id, aisle: 'inne' }, checked_at: null, ask_pack: false, meals: [], ...changes }) as unknown as ListItemDTO;
const bought = { checked_at: '2026-12-04T10:00:00Z' };

let app: ReactTestRenderer;
const open = (rows?: object[]) => {
  mockRows = rows;
  act(() => { app = create(<ListScreen />, { createNodeMock: () => ({ scrollTo: mockScrollTo }) }); });
};
const all = (name: string) => app.root.findAllByType(name as never).map(({ props }) => props);
const choose = (name: string) =>
  act(() => all('PopMenu')[0]!.options.find((option: { name: string }) => option.name === name).onPress());

beforeEach(() => {
  jest.useFakeTimers();
  jest.clearAllMocks();
  mockLast = '';
  mockIsNothingPlanned = false;
});
afterEach(() => {
  act(() => app.unmount());
  act(() => setArrived([]));
  jest.useRealTimers();
});

it('never shows an empty List before it is fetched', () => {
  open();
  expect(all('Pending')).toHaveLength(1);
  expect(all('BigButton')).toHaveLength(0);
  act(() => app.unmount());
  open([]);
  expect(all('BigButton')).toMatchObject([{ text: 'shopping:buy' }]);
  // One orange button on a screen.
  expect(all('DockButton')).toMatchObject([{ isMain: false }]);
});

it('offers to clear once everything but the things for later is bought', () => {
  const later = row(2, { product: { id: 2, aisle: 'mieso' }, meals: [{ name: 'Gulasz', date: '2026-12-09' }] });
  open([row(1), later]);
  expect(all('BigButton')).toHaveLength(0);
  act(() => app.unmount());
  open([row(1, bought), later]);
  expect(all('DoneTile')).toHaveLength(0);
  act(() => all('BigButton')[0]!.onPress());
  expect(mockClear).toHaveBeenCalledTimes(1);
  act(() => app.unmount());
  open([row(1, bought)]);
  expect(all('DoneTile')).toHaveLength(1);
});

it('asks about the pack of what was just bought', () => {
  mockLast = 'r1';
  open([row(1, { ...bought, ask_pack: true }), row(2, { ...bought, ask_pack: true })]);
  expect(all('PackQuestion')).toMatchObject([{ row: { id: 'r1' } }]);
  expect(all('NotificationQuestion')).toHaveLength(0);
});

it('opens a menu from the plus, or adds at once when the List is empty', () => {
  open([row(1)]);
  act(() => all('DockButton')[0]!.onPress());
  expect(all('PopMenu')).toMatchObject([{ isOpen: true }]);
  choose('shopping:buy');
  expect(mockShopping).toHaveBeenCalledTimes(1);
  choose('list:add');
  expect(mockAdd).toHaveBeenCalledWith('list');
  act(() => app.unmount());
  open([]);
  act(() => all('DockButton')[0]!.onPress());
  expect(mockAdd).toHaveBeenCalledTimes(2);
  expect(all('PopMenu')).toMatchObject([{ isOpen: false }]);
});

it('tells to plan first instead of opening an empty shopping', () => {
  mockIsNothingPlanned = true;
  open([row(1)]);
  choose('shopping:buy');
  expect(mockShopping).not.toHaveBeenCalled();
  expect(mockMessage).toHaveBeenCalledWith(expect.objectContaining({ text: 'shopping:nothing_planned' }));
  mockMessage.mock.calls[0][0].action.onPress();
  expect(mockGoToTab).toHaveBeenCalledWith('menu');
});

it('goes to what the shopping has just brought', () => {
  open([row(1), row(2)]);
  act(() => {
    const [card] = all('AisleCard');
    card!.onPlace(900);
    card!.onRowPlace('r2', 110);
    app.root.findByType('ScrollView' as never).props.onContentSizeChange(0, 3000);
    app.root.findByType('ScrollView' as never).props.onLayout({ nativeEvent: { layout: { height: 800 } } });
  });
  act(() => setArrived([2]));
  act(() => { jest.advanceTimersByTime(400); });
  expect(mockScrollTo).toHaveBeenCalledTimes(1);
  expect(mockScrollTo).toHaveBeenCalledWith({ y: 900 + 110 - 100 - 58, animated: false });
});
