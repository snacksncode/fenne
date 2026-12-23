/// <reference types="jest" />
import { act, create, type ReactTestRenderer } from 'react-test-renderer';
import { Step } from '@/components/cook/step';
import { haptics } from '@/lib/haptics';
import { recipeSteps } from '@/lib/recipe-steps';

jest.mock('react-i18next', () => ({ useTranslation: () => ({ t: (key: string) => key }) }));
jest.mock('react-native-reanimated', () => ({ __esModule: true, default: { Text: 'AnimatedText' } }));
jest.mock('@/components/native/text', () => ({ Text: 'Text' }));
jest.mock('@/lib/haptics', () => ({ haptics: { select: jest.fn(), tap: jest.fn() } }));

const [step] = recipeSteps('<p>Duś 10 min.</p>');
const onSelect = jest.fn();
const onTimer = jest.fn();
let app: ReactTestRenderer;
const draw = (isCurrent: boolean) => {
  act(() => {
    app = create(
      <Step step={step} number={1} isWide={false} title={null} isCurrent={isCurrent} onSelect={onSelect} onTimer={onTimer} onLayout={() => {}} />
    );
  });
  // The element that the phone gets, with what `Pressable` adds.
  return app.root.find(({ type, props }) => typeof type === 'string' && 'accessibilityActions' in props).props;
};
beforeEach(() => jest.clearAllMocks());
afterEach(() => act(() => app.unmount()));

it('is a selected element for a screen reader, not an unavailable one', () => {
  const { accessibilityRole, accessibilityState } = draw(true);
  expect(accessibilityRole).toBe('button');
  expect(accessibilityState.selected).toBe(true);
  expect(accessibilityState.disabled).toBeFalsy();
});

it('starts a timer of the current step from the menu of a screen reader', () => {
  const { accessibilityActions, onAccessibilityAction } = draw(true);
  onAccessibilityAction({ nativeEvent: { actionName: accessibilityActions[0].name } });
  expect(onTimer).toHaveBeenCalledWith(step.timers[0]);
});

it('goes only to another step', () => {
  const press = () => app.root.find(({ props }) => 'accessibilityActions' in props && 'onPress' in props).props.onPress();
  draw(true);
  press();
  expect(onSelect).not.toHaveBeenCalled();
  expect(haptics.select).not.toHaveBeenCalled();
  act(() => app.unmount());
  expect(draw(false).accessibilityState.selected).toBe(false);
  press();
  expect(onSelect).toHaveBeenCalledTimes(1);
});
