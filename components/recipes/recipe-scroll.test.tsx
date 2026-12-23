import { Platform } from 'react-native';
import { act, create, type ReactTestRenderer } from 'react-test-renderer';
import type { RecipeDTO } from '@/data/recipes';
import { RecipeScroll } from './recipe-scroll';

let mockOffset = 0;
let mockOnScroll: () => void;
jest.mock('react-i18next', () => ({ useTranslation: () => ({ t: (key: string) => key }) }));
jest.mock('react-native-worklets', () => ({ scheduleOnRN: (task: (value: boolean) => void, value: boolean) => task(value) }));
jest.mock('react-native-reanimated', () => {
  const { useEffect: once } = jest.requireActual<{ useEffect: (task: () => void, dependencies: []) => void }>('react');
  return {
    __esModule: true,
    default: { ScrollView: 'ScrollView', View: 'View' },
    useAnimatedRef: () => ({ current: null }),
    useSharedValue: () => ({ set: () => {} }),
    useScrollOffset: () => ({ get: () => mockOffset }),
    useAnimatedStyle: () => ({}),
    // As on a phone: once at the start and then only when something scrolls, always with what it got first.
    useAnimatedReaction: (prepare: () => boolean, react: (now: boolean, before: boolean | null) => void) =>
      once(() => {
        let before: boolean | null = null;
        mockOnScroll = () => {
          const now = prepare();
          react(now, before);
          before = now;
        };
        mockOnScroll();
      }, []),
  };
});
jest.mock('expo-router', () => ({
  Stack: { Screen: () => null, Toolbar: Object.assign(() => null, { View: () => null }) },
  useIsFocused: () => true,
  useRouter: () => ({}),
}));
jest.mock('expo-router/react-navigation', () => ({ useNavigationState: () => false, useRoute: () => ({ key: 'recipe' }) }));
jest.mock('react-native-safe-area-context', () => ({ useSafeAreaInsets: () => ({ top: 60, bottom: 34 }) }));
jest.mock('expo-status-bar', () => ({ StatusBar: 'StatusBar' }));
jest.mock('@/components/native/text', () => ({ Text: 'Text' }));
jest.mock('@/components/recipes/photo-button', () => ({ PhotoButton: 'PhotoButton' }));
jest.mock('@/components/recipes/recipe-photo', () => ({ RecipePhoto: 'RecipePhoto' }));

let screen: ReactTestRenderer;
const view = (photo_id: number | null) => (
  <RecipeScroll recipe={{ id: 1, name: 'Placki', photo_id } as RecipeDTO} onEdit={() => {}} ref={() => {}}>
    {null}
  </RecipeScroll>
);
const isClockLight = () => screen.root.findAll(({ type }) => String(type) === 'StatusBar').length > 0;
const scrollTo = (offset: number) => {
  mockOffset = offset;
  act(mockOnScroll);
};

it('has a light clock also on a photo that comes after the recipe', () => {
  act(() => { screen = create(view(null)); });
  expect(isClockLight()).toBe(false);
  act(() => screen.update(view(7)));
  expect(isClockLight()).toBe(true);
  scrollTo(1000);
  expect(isClockLight()).toBe(false);
  scrollTo(0);
  expect(isClockLight()).toBe(true);
  act(() => screen.unmount());
});

it('leaves the clock as it is on Android, where the photo starts under the bar', () => {
  const system = jest.replaceProperty(Platform, 'OS', 'android');
  act(() => { screen = create(view(7)); });
  expect(isClockLight()).toBe(false);
  act(() => screen.unmount());
  system.restore();
});
