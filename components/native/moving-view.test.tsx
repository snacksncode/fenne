import { FadeIn, FadeOut, LinearTransition } from 'react-native-reanimated';
import { act, create, type ReactTestRenderer } from 'react-test-renderer';
import { MovingView, Still } from '@/components/native/moving-view';

const List = ({ rows, drawn }: { rows: string[]; drawn: string[] }) => (
  <Still rows={new Set(rows)}>{drawn.map((row) => <MovingView key={row} row={row} entering={FadeIn} />)}</Still>
);
let screen: ReactTestRenderer;
const comes = (row: string) => screen.root.findByProps({ row }).findByType('View' as never).props.entering !== undefined;

it('does not let a row come in when somebody scrolls to it, only when it is new', async () => {
  await act(async () => { screen = create(<List rows={['milk', 'eggs']} drawn={['milk']} />); });
  expect(comes('milk')).toBe(false);
  await act(async () => screen.update(<List rows={['milk', 'eggs']} drawn={['milk', 'eggs']} />));
  expect(comes('eggs')).toBe(false);
  await act(async () => screen.update(<List rows={['milk', 'eggs', 'bread']} drawn={['milk', 'eggs', 'bread']} />));
  expect(comes('bread')).toBe(true);
});

it('moves nothing on a screen before it is seen and has measured itself', async () => {
  jest.useFakeTimers();
  const Screen = ({ isShown, drawn }: { isShown: boolean; drawn: string[] }) => (
    <Still isShown={isShown}>
      <Still>{drawn.map((row) => <MovingView key={row} row={row} entering={FadeIn} exiting={FadeOut} layout={LinearTransition} />)}</Still>
    </Still>
  );
  const moves = (row: string) => {
    const { entering, exiting, layout } = screen.root.findByProps({ row }).findByType('View' as never).props;
    return [entering, exiting, layout].map((motion) => motion !== undefined);
  };
  await act(async () => { screen = create(<Screen isShown={false} drawn={['milk']} />); });
  await act(async () => jest.advanceTimersByTime(5000));
  await act(async () => screen.update(<Screen isShown drawn={['milk', 'eggs']} />));
  expect([moves('milk'), moves('eggs')]).toEqual([[false, false, false], [false, false, false]]);
  await act(async () => jest.advanceTimersByTime(200));
  await act(async () => screen.update(<Screen isShown drawn={['milk', 'eggs', 'bread']} />));
  // What came before that never comes in, but from now on it can go.
  expect([moves('eggs'), moves('bread')]).toEqual([[false, true, true], [true, true, true]]);
  jest.useRealTimers();
});
