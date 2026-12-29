/// <reference types="jest" />
import { act, create, type ReactTestRenderer } from 'react-test-renderer';
import { CookParagraph } from '@/components/cook/cook-text';
import { nameOf } from '@/components/cook/timer-name';
import { findTimers, recipeText } from '@/lib/recipe-text';

jest.mock('react-i18next', () => ({ useTranslation: () => ({ t: (key: string) => key }) }));
jest.mock('@/hooks/use-styles', () => ({ useColors: () => ({}) }));
jest.mock('@/components/native/text', () => ({ Text: 'Text', MOST: {} }));
jest.mock('@/components/native/glass-touch', () => ({ GlassTouch: 'GlassTouch' }));

const [paragraph] = recipeText('<p>Podsmaż cebulę. Duś 10 min. Podaj.</p>');
const onTimer = jest.fn();
let app: ReactTestRenderer;
beforeEach(() => {
  jest.clearAllMocks();
  act(() => { app = create(<CookParagraph paragraph={paragraph!} clockOf={() => 'ready'} onTimer={onTimer} />); });
});
afterEach(() => act(() => app.unmount()));
const timer = { ...paragraph!.timers[0], name: 'Duś 10 min' };

it('has a button for a time and nothing on the other words', () => {
  act(() => app.root.findByType('GlassTouch' as never).props.onPress());
  expect(onTimer).toHaveBeenCalledWith(timer);
  const words = app.root.findAll(({ type }) => String(type) === 'Text').flatMap(({ props }) => (typeof props.children === 'string' ? props.children : []));
  expect(words).toEqual(['10 min']);
});

it('is read whole by a screen reader, which can start the timer too', () => {
  const [read] = app.root.findAll(({ props }) => props.accessibilityLabel === paragraph!.text).map(({ props }) => props);
  expect(read!.accessibilityActions).toHaveLength(1);
  act(() => read!.onAccessibilityAction({ nativeEvent: { actionName: read!.accessibilityActions[0].name } }));
  expect(onTimer).toHaveBeenCalledWith(timer);
});

it.each([
  ['Gotuj 25 minut', ['Gotuj 25 minut']],
  ['Dodaj 1.5 l wody. Gotuj ok. 5 min! Odcedź.', ['5 min']],
  ['Smaż 3 minuty, potem duś 1 h.', ['Smaż 3 minuty', 'duś 1 h']],
  ['Wyłóż spód formy i piecz 10 minut', ['piecz 10 minut']],
  ['Bake 1 hour and 15 minutes then serve', ['Bake 1 hour and 15 minutes']],
  ['Podsmaż mięso na oliwie, 6 minut. Podaj.', ['Podsmaż mięso na oliwie, 6 minut']],
])('names the timers of "%s"', (text, names) => expect(findTimers(text).map((time) => nameOf(time, text))).toEqual(names));
