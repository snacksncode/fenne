/// <reference types="jest" />
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import * as Notifications from 'expo-notifications';
import { useEffect } from 'react';
import { act, create, type ReactTestRenderer } from 'react-test-renderer';
import { useCooking } from '@/data/cooking';

const mockPermission = { granted: true };
jest.mock('expo-notifications', () => ({
  SchedulableTriggerInputTypes: { DATE: 'date' },
  requestPermissionsAsync: jest.fn(async () => mockPermission),
  scheduleNotificationAsync: jest.fn(async () => ''),
  cancelScheduledNotificationAsync: jest.fn(async () => {}),
  dismissNotificationAsync: jest.fn(async () => {}),
}));

const HOUR = 60 * 60 * 1000;
const leczo = { id: 7, name: 'Leczo ', notes: '<p>Pokrój.</p><p>Duś 10–12 min.</p><p>Piecz 1 godz.</p>' };

let client: QueryClient;
let app: ReactTestRenderer | undefined;
let cooking: ReturnType<typeof useCooking>;
function Screen({ recipe }: { recipe: typeof leczo }) {
  const current = useCooking(recipe);
  useEffect(() => {
    cooking = current;
  });
  return null;
}
/** Leaves the screen and opens it again. */
async function open(recipe = leczo) {
  act(() => app?.unmount());
  act(() => {
    app = create(
      <QueryClientProvider client={client}>
        <Screen recipe={recipe} />
      </QueryClientProvider>
    );
  });
  await run(() => {});
}
const run = (change: () => void) =>
  act(async () => {
    change();
    await jest.advanceTimersByTimeAsync(10);
  });
const wait = (time: number) => jest.setSystemTime(Date.now() + time);

beforeEach(async () => {
  jest.useFakeTimers();
  jest.clearAllMocks();
  mockPermission.granted = true;
  client = new QueryClient({ defaultOptions: { queries: { gcTime: Infinity } } });
  await open();
});
afterEach(() => {
  act(() => app?.unmount());
  app = undefined;
  client.clear();
  jest.useRealTimers();
});

it('goes step by step and stays between the first and the last one', async () => {
  expect([cooking.step?.text, cooking.isLast]).toEqual(['Pokrój.', false]);
  await run(() => cooking.goTo(-1));
  expect(cooking.index).toBe(0);
  await run(() => cooking.goTo(2));
  expect([cooking.step?.text, cooking.isLast]).toEqual(['Piecz 1 godz.', true]);
  await run(() => cooking.goTo(3));
  expect(cooking.index).toBe(2);
});

it('works without steps', async () => {
  await open({ ...leczo, id: 8, notes: '<html>\n<p></p>\n</html>' });
  expect(cooking).toMatchObject({ isReady: true, steps: [], step: null, isLast: true });
  await run(() => cooking.toggle(1));
  expect(cooking.checked).toEqual([1]);
});

it('remembers the place after the screen was left, for each recipe', async () => {
  await run(() => {
    cooking.goTo(1);
    cooking.toggle(1);
    cooking.toggle(2);
    cooking.toggle(1);
  });
  await open({ ...leczo, id: 8 });
  expect([cooking.index, cooking.checked]).toEqual([0, []]);
  await open();
  expect([cooking.index, cooking.checked]).toEqual([1, [2]]);

  await open({ ...leczo, notes: '<p>Pokrój.</p>' });
  expect([cooking.index, cooking.step?.text]).toEqual([0, 'Pokrój.']);
});

it('starts again the next day', async () => {
  await run(() => cooking.goTo(1));
  wait(11 * HOUR);
  await open();
  expect(cooking.index).toBe(1);
  wait(2 * HOUR);
  await open();
  expect(cooking.index).toBe(0);
});

it('a timer rings after the shorter time, also outside the app', async () => {
  await run(() => cooking.goTo(1));
  const endsAt = Date.now() + 600_000;
  await run(() => cooking.start(cooking.step!.timers[0]));

  expect(cooking.timers).toEqual([{ id: expect.any(String), step: 1, start: expect.any(Number), text: '10–12 min', endsAt }]);
  expect(Notifications.scheduleNotificationAsync).toHaveBeenCalledWith({
    identifier: cooking.timers[0].id,
    content: { title: 'Leczo', body: '10–12 min', sound: true, data: { type: 'timer', recipe_id: 7 } },
    trigger: { type: 'date', date: endsAt, channelId: 'reminders' },
  });
});

it('a stopped timer does not ring', async () => {
  await run(() => cooking.start(cooking.steps[1].timers[0]));
  const [{ id }] = cooking.timers;
  await run(() => cooking.stop(id));

  expect(cooking.timers).toEqual([]);
  expect(Notifications.cancelScheduledNotificationAsync).toHaveBeenCalledWith(id);
});

it('there is one timer for one place in the text', async () => {
  await run(() => cooking.goTo(1));
  const start = () => run(() => cooking.start(cooking.step!.timers[0]));
  await start();
  const [{ id }] = cooking.timers;
  await start();
  expect(cooking.timers.map((timer) => timer.id)).toEqual([id]);
  wait(HOUR);
  await start();
  expect(cooking.timers).toHaveLength(1);
  expect(cooking.timers[0].id).not.toBe(id);
});

it('a timer stopped before the answer about notifications does not ring either', async () => {
  let answer = (_: { granted: boolean }) => {};
  jest.mocked(Notifications.requestPermissionsAsync).mockReturnValueOnce(new Promise((resolve) => { answer = resolve as never; }));
  await run(() => cooking.start(cooking.steps[1].timers[0]));
  await run(() => cooking.stop(cooking.timers[0].id));
  await run(() => answer({ granted: true }));

  expect(Notifications.scheduleNotificationAsync).not.toHaveBeenCalled();
});

it('a timer is on the screen also without the permission', async () => {
  mockPermission.granted = false;
  await run(() => cooking.start(cooking.steps[1].timers[0]));

  expect(cooking.timers).toHaveLength(1);
  expect(Notifications.scheduleNotificationAsync).not.toHaveBeenCalled();
});

it('finishing forgets the place but not what is still in the oven', async () => {
  await run(() => {
    cooking.goTo(2);
    cooking.toggle(1);
    cooking.start(cooking.steps[1].timers[0]);
    cooking.start(cooking.steps[2].timers[0]);
  });
  wait(HOUR / 2);
  await run(() => cooking.finish());

  expect([cooking.index, cooking.checked]).toEqual([0, []]);
  expect(cooking.timers.map(({ text }) => text)).toEqual(['1 godz.']);
});
