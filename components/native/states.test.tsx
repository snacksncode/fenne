/// <reference types="jest" />
import { act, create, type ReactTestRenderer } from 'react-test-renderer';
import { Pending } from '@/components/native/states';
import { ApiError } from '@/lib/errors';

let mockIsOnline = true;
jest.mock('react-i18next', () => ({ useTranslation: () => ({ t: (key: string | string[]) => [key].flat()[0] }) }));
jest.mock('@/hooks/use-is-online', () => ({ useIsOnline: () => mockIsOnline }));
jest.mock('@/components/native/button', () => ({ Button: 'Button' }));
jest.mock('@/components/native/empty-tile', () => ({ EmptyTile: 'EmptyTile', DoneTile: 'DoneTile' }));
jest.mock('@/components/native/text', () => ({ Text: 'Text' }));
jest.mock('@/components/native/touch', () => ({ Touch: 'Touch' }));
jest.mock('@/lib/haptics', () => ({ haptics: {} }));

type Query = Parameters<typeof Pending>[0]['query'];
const failed = Object.assign(new ApiError(500, {}), { requestId: 'ab12cd34-ffff' });
let app: ReactTestRenderer;
let end: () => void;
const refetch = jest.fn(() => new Promise<never>((resolve) => (end = resolve as () => void)));
const loading: Query = { error: null, errorUpdateCount: 0, fetchStatus: 'fetching', refetch };
const broken: Query = { error: failed, errorUpdateCount: 1, fetchStatus: 'idle', refetch };
const screen = (query: Query) => <Pending query={query} what="what" skeleton="skeleton" />;
const show = (query: Query) => act(() => app.update(screen(query)));
const texts = () => app.root.findAllByType('Text' as never).map(({ props }) => props.children);
const button = () => app.root.findByType('Button' as never).props;

beforeEach(() => {
  mockIsOnline = true;
  jest.useFakeTimers();
  act(() => { app = create(screen(loading)); });
});
afterEach(() => {
  act(() => app.unmount());
  jest.useRealTimers();
});

it('shows the skeleton only after a while', () => {
  expect(app.toJSON()).toBeNull();
  act(() => { jest.advanceTimersByTime(500); });
  expect(app.toJSON()).toBe('skeleton');
});

it('keeps the error while it tries again, and gives a number when that fails too', async () => {
  show(broken);
  expect(texts()).toEqual(['what', 'errors:server']);
  act(() => button().onPress());
  show({ ...broken, error: null, fetchStatus: 'fetching' });
  expect(texts()[0]).toBe('what');
  expect(button().isLoading).toBe(true);
  await act(async () => end());
  show({ ...broken, errorUpdateCount: 2 });
  expect(button().isLoading).toBe(false);
  expect(app.root.findAllByType('Touch' as never)).toHaveLength(1);
});

it('forgets the error of another query', () => {
  show(broken);
  show(loading);
  expect(texts()).toEqual([]);
});

it('says that there is no internet and does not wait for it with the button', () => {
  mockIsOnline = false;
  show({ ...loading, fetchStatus: 'paused' });
  expect(texts()).toEqual(['what', 'errors:no_internet']);
  act(() => button().onPress());
  expect(button().isLoading).toBe(false);
});
