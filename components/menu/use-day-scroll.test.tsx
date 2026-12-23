/// <reference types="jest" />
import { act, create } from 'react-test-renderer';
import { useDayScroll } from '@/components/menu/use-day-scroll';

let mockIsStill = false;
jest.mock('react-native-reanimated', () => ({ useReducedMotion: () => mockIsStill }));
jest.mock('react-native-safe-area-context', () => ({ useSafeAreaInsets: () => ({ top: 0, bottom: 0 }) }));
jest.mock('@/components/menu/day-scroll', () => ({ useCovered: () => 0 }));

const list = { scrollToIndex: jest.fn(), scrollToOffset: jest.fn(), getLayout: () => undefined, getAbsoluteLastScrollOffset: () => 0 };
const days = [{ date: '2026-12-22', meals: [] }, { date: '2026-12-23', meals: [] }];
const seen = jest.fn();
function Probe() {
  seen(useDayScroll({ current: list as never }, days));
  return null;
}

it.each([false, true])('goes to a day, at once with reduced motion: %s', async (isStill) => {
  mockIsStill = isStill;
  jest.clearAllMocks();
  await act(async () => void create(<Probe />));
  const scroll: ReturnType<typeof useDayScroll> = seen.mock.lastCall![0];
  scroll.keepTop(-10);
  await act(async () => scroll.show('2026-12-23'));
  expect(list.scrollToIndex).toHaveBeenCalledWith(expect.objectContaining({ index: 1, animated: !isStill }));
  await act(async () => scroll.show('2026-12-22'));
  expect(list.scrollToOffset).toHaveBeenCalledWith({ offset: -10, animated: !isStill });
});
