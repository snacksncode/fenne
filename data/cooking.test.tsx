/// <reference types="jest" />
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import * as Notifications from 'expo-notifications';
import { useEffect } from 'react';
import { act, create, type ReactTestRenderer } from 'react-test-renderer';
import { useCooking, useTimers } from '@/data/cooking';
import { type Paragraph, recipeText } from '@/lib/recipe-text';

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
let cooking: ReturnType<typeof useCooking> & ReturnType<typeof useTimers>;
function Screen({ recipe }: { recipe: typeof leczo }) {
  const current = { ...useCooking(recipe), ...useTimers() };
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

const text = recipeText(leczo.notes);
/** Starts the timer of a paragraph. */
const start = (at: number) => cooking.start(text[at]!, text[at]!.timers[0]!);

it('starts again the next day, but not what is still in the oven', async () => {
  await run(() => {
    start(1);
    start(2);
  });
  client.setQueryData<{ timers: { endsAt: number }[] }>(['cooking', 7], (now) => ({ ...now!, timers: now!.timers.map((one, at) => (at ? { ...one, endsAt: Date.now() + 14 * HOUR } : one)) }));
  wait(11 * HOUR);
  await open();
  expect(cooking.timers).toHaveLength(2);
  wait(2 * HOUR);
  await open();
  expect(cooking.timers.map(({ name }) => name)).toEqual(['1 godz.']);
});

it('a timer rings after the shorter time, also outside the app', async () => {
  const endsAt = Date.now() + 600_000;
  await run(() => start(1));

  expect(cooking.timers).toEqual([{ id: expect.any(String), recipe: { id: 7, name: 'Leczo ' }, paragraph: 'Duś 10–12 min.', start: expect.any(Number), name: '10–12 min', short: '10–12 min', endsAt }]);
  expect(Notifications.scheduleNotificationAsync).toHaveBeenCalledWith({
    identifier: cooking.timers[0].id,
    content: { title: 'Leczo', body: '10–12 min', sound: true, data: { type: 'timer', recipe_id: 7 } },
    trigger: { type: 'date', date: endsAt, channelId: 'reminders' },
  });
});

it('a stopped timer does not ring', async () => {
  await run(() => start(1));
  const [timer] = cooking.timers;
  await run(() => cooking.stop(timer!));

  expect(cooking.timers).toEqual([]);
  expect(Notifications.cancelScheduledNotificationAsync).toHaveBeenCalledWith(timer!.id);
});

it('there is one timer for one place in the text', async () => {
  await run(() => start(1));
  const [{ id }] = cooking.timers;
  await run(() => start(1));
  expect(cooking.timers.map((timer) => timer.id)).toEqual([id]);
  wait(HOUR);
  await run(() => start(1));
  expect(cooking.timers).toHaveLength(1);
  expect(cooking.timers[0].id).not.toBe(id);
});

it('a paused timer does not ring and goes on with the time it has left', async () => {
  await run(() => start(1));
  const [{ id }] = cooking.timers;
  wait(400_000);
  await run(() => cooking.pause(cooking.timers[0]));
  expect(Notifications.cancelScheduledNotificationAsync).toHaveBeenCalledWith(id);
  expect(cooking.timers[0].endsAt).toBeNull();
  wait(HOUR);
  const left = cooking.timers[0].left!;
  expect(Math.round(left / 1000)).toBe(200);
  const now = Date.now();
  await run(() => start(1));
  expect(cooking.timers).toHaveLength(1);
  expect(cooking.timers[0].endsAt).toBe(now + left);
  expect(Notifications.scheduleNotificationAsync).toHaveBeenCalledTimes(2);
});

it('a timer stopped before the answer about notifications does not ring either', async () => {
  let answer = (_: { granted: boolean }) => {};
  jest.mocked(Notifications.requestPermissionsAsync).mockReturnValueOnce(new Promise((resolve) => { answer = resolve as never; }));
  await run(() => start(1));
  await run(() => cooking.stop(cooking.timers[0]));
  await run(() => answer({ granted: true }));

  expect(Notifications.scheduleNotificationAsync).not.toHaveBeenCalled();
});

it('a timer is on the screen also without the permission', async () => {
  mockPermission.granted = false;
  await run(() => start(1));

  expect(cooking.timers).toHaveLength(1);
  expect(Notifications.scheduleNotificationAsync).not.toHaveBeenCalled();
});

it('has any number of timers, the one that ends first before the others, each named after its part', async () => {
  const notes = '<h2>Spód</h2><p>Piecz 10 min.</p><h2>Masa</h2><p>Piecz 10 min.</p><p>Gotuj 5 min, potem studź 20 min.</p>';
  await open({ ...leczo, id: 9, notes });
  const [base, filling, last] = recipeText(notes).filter(({ kind }) => kind === 'text') as [Paragraph, Paragraph, Paragraph];
  await run(() => {
    cooking.start(base, { ...base.timers[0]!, name: 'Piecz 10 min' });
    cooking.start(filling, { ...filling.timers[0]!, name: 'Odstaw na 10 min' });
    last.timers.forEach((timer) => cooking.start(last, timer));
  });
  expect(cooking.timers.map(({ name }) => name)).toEqual(['Masa: 5 min', 'Spód: piecz 10 min', 'Masa: odstaw na 10 min', 'Masa: 20 min']);
  expect(cooking.timers.map(({ short }) => short)).toEqual(['Masa: 5 min', 'Spód: piecz', 'Masa: odstaw', 'Masa: 20 min']);
  expect(jest.mocked(Notifications.scheduleNotificationAsync).mock.calls.map(([{ content }]) => content.body)).toContain('Masa: odstaw na 10 min');

  await run(() => cooking.pause(cooking.timers[0]));
  expect(cooking.timers.at(-1)?.name).toBe('Masa: 5 min');
});

it('knows the timers of all recipes on every screen, and drops the old ones', async () => {
  await run(() => start(2));
  await open({ ...leczo, id: 8, name: 'Zupa' });
  await run(() => start(1));
  expect(cooking.timers.map(({ recipe, name }) => [recipe.id, name])).toEqual([[8, '10–12 min'], [7, '1 godz.']]);

  await run(() => cooking.stop(cooking.timers[1]!));
  expect(cooking.timers.map(({ recipe }) => recipe.id)).toEqual([8]);
  // Nobody has put it away since yesterday.
  wait(13 * HOUR);
  await open();
  expect(cooking.timers).toEqual([]);
  act(() => client.clear());
  expect(cooking.timers).toEqual([]);
});
