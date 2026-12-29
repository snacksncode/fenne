import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  dehydrate,
  hashKey,
  hydrate,
  notifyManager,
  onlineManager,
  useMutationState,
  useQuery,
  useQueryClient,
  type DefaultError,
  type DehydratedState,
  type Mutation,
  type QueryClient,
  type QueryKey,
  type UseQueryOptions,
} from '@tanstack/react-query';
import { keys, refresh, stopFetching, type Resource } from '@/data/keys';
import { ApiError, isFinalError, RepeatedCrashError, SessionChangedError } from '@/lib/errors';

/**
 * The queue of changes that also work without a connection.
 *
 * - Every unfinished change is on disk, also while it is being sent, and starts again with the app.
 * - Changes go one at a time, in the order they were made. Those from the disk are older than anything done since the
 *   start, so nothing is sent before they are read.
 * - A lost connection and a busy or restarting server are waited for without a limit. A 4xx, or a 500 repeated
 *   `MAX_CRASHES` times, ends the change, so that the next ones can go. `useFailedChange` tells what was not saved
 *   and why, also after a restart, until the person has seen it.
 * - The cache holds only what the server said. `useQueryWithChanges` adds waiting changes on top, so a refused
 *   change disappears from the screen by itself and a refresh never hides a waiting one.
 * - What the changes touch is fetched once the last of them is saved, and not after each one: a whole shopping done without a
 *   connection is thirty changes and one refresh.
 * - A change remembers the household it was made in. The server refuses it when the person has been moved since then.
 *
 * A change can reach the server twice, so `variables` must hold everything that makes it repeatable: ids and the
 * time are chosen before it enters the queue, and values are complete ("set 3", not "add 1").
 */
type Change<Data, Variables, Answer = unknown> = {
  /** Saved on phones with the waiting changes. Never rename it. */
  name: string;
  /** The data in which the change is visible before the server confirms it. */
  queryKey: QueryKey;
  /** What it changes on the server. */
  changes: (variables: Variables) => Resource[];
  /** Has to use `apiFor(householdId)`. The household is missing only when the phone did not know it yet. */
  send: (variables: Variables, householdId?: number) => Promise<Answer>;
  /** Must give the same result when the data already contains the change. */
  apply: (data: Data, variables: Variables) => Data;
  /** The data once the change is saved, when the answer says more than `apply`. */
  keep?: (data: Data, variables: Variables, answer: Answer) => Data;
  /** What it is about, e.g. "masło", for telling that it was not saved. Asked when the change is made, because later it may be gone from the data. */
  nameOf: (data: Data | undefined, variables: Variables) => string | undefined;
};

/** Saved with every change. */
type Origin = {
  householdId?: number;
  thing?: string;
};

const KEY = 'change';
/** About five minutes, enough for a server to restart or get well again. */
const MAX_CRASHES = 15;
/** Each has its own data and variables, which only its name tells. */
const registered = new Map<string, Change<any, any, any>>();

const isWaiting = (mutation: Mutation) =>
  mutation.options.mutationKey?.[0] === KEY && mutation.state.status === 'pending';

const isRefused = (mutation: Mutation) =>
  mutation.options.mutationKey?.[0] === KEY && mutation.state.error instanceof ApiError;

function changeOf(mutationKey: QueryKey | undefined) {
  const change = registered.get(mutationKey?.[1] as string);
  if (!change) throw new Error(`Unknown change: ${mutationKey?.[1]}`);
  return change;
}

type Waiting = { name: string; variables: unknown };
const describe = ({ options, state }: Mutation): Waiting => ({
  name: options.mutationKey?.[1] as string,
  variables: state.variables,
});

/** The waiting changes that are visible in this data. */
const waitingIn = (queryKey: QueryKey) => (mutation: Mutation) =>
  isWaiting(mutation) && hashKey(changeOf(mutation.options.mutationKey).queryKey) === hashKey(queryKey);

const withChanges = <Data>(data: Data, waiting: Waiting[]) =>
  waiting.reduce((result, { name, variables }) => registered.get(name)!.apply(result, variables) as Data, data);

/** Call it when a module loads, and load that module in app/_layout.tsx, before saved changes are read. */
export function defineChange<Data, Variables, Answer = unknown>(change: Change<Data, Variables, Answer>) {
  registered.set(change.name, change);
  return change;
}

/** Puts changes in the queue. It listens to nothing, so it costs a row of a list nothing. */
export function useChange<Data, Variables, Answer>(change: Change<Data, Variables, Answer>) {
  const client = useQueryClient();
  return (variables: Variables) => {
    const mutation = client.getMutationCache().build<unknown, DefaultError, Variables, unknown>(client, { mutationKey: [KEY, change.name] });
    // `useFailedChange` tells about a failure.
    mutation.execute(variables).catch(() => {});
  };
}

/** The data with waiting changes as they are now, for what happens after a touch. The screen itself uses `useQueryWithChanges`. */
export function readWithChanges<Data>(client: QueryClient, queryKey: QueryKey, except?: unknown) {
  const data = client.getQueryData<Data>(queryKey);
  const waiting = client.getMutationCache().getAll().filter(waitingIn(queryKey)).filter(({ state }) => state.variables !== except);
  return data === undefined ? undefined : withChanges(data, waiting.map(describe));
}

/** Teaches a query client to send changes, including those read from disk. */
export function setUpChanges(client: QueryClient) {
  const crashes = new WeakMap<object, number>();
  const touched = new Set<Resource>();
  const refreshTouched = () => {
    const resources = [...touched];
    touched.clear();
    if (resources.length) void refresh(client, ...resources);
  };
  client.setMutationDefaults([KEY], {
    scope: { id: KEY },
    networkMode: 'online',
    // A refused change waits until it is seen, however long that takes.
    gcTime: Infinity,
    retry: (_count, error) => !isFinalError(error),
    retryDelay: (count) => Math.min(1000 * 2 ** count, 30_000),
    onMutate: (variables: unknown, { mutationKey }): Origin => {
      const { queryKey, nameOf } = changeOf(mutationKey);
      return {
        householdId: client.getQueryData<{ id: number }>(keys.family)?.id,
        thing: nameOf(readWithChanges(client, queryKey, variables), variables)?.trim(),
      };
    },
    mutationFn: async (variables: unknown, { mutationKey }) => {
      await gate.opening;
      // A change waiting for its next try outlives a sign-out. It must not go out with somebody else's token.
      const current = client.getMutationCache().getAll().find((mutation) => mutation.state.variables === variables);
      if (!current) throw new SessionChangedError();
      const { householdId } = (current.state.context ?? {}) as Origin;
      try {
        return await changeOf(mutationKey).send(variables, householdId);
      } catch (error) {
        if (!(error instanceof ApiError) || error.status !== 500) throw error;
        const change = variables as object;
        const count = (crashes.get(change) ?? 0) + 1;
        crashes.set(change, count);
        throw count < MAX_CRASHES ? error : new RepeatedCrashError(error);
      }
    },
    onSuccess: (answer, variables, _context, { mutationKey }) => {
      const { queryKey, apply, keep = apply, changes } = changeOf(mutationKey);
      changes(variables).forEach((resource) => touched.add(resource));
      const isLast = !client.getMutationCache().getAll().some((mutation) => isWaiting(mutation) && mutation.state.variables !== variables);
      // An answer from before this change would hide it for a moment. A refresh replaces such fetches by itself.
      if (!isLast) stopFetching(client, ...touched);
      // The change stops waiting before fresh data arrives, so until then the cache has to contain it.
      client.setQueryData(queryKey, (data: unknown) => (data === undefined ? data : keep(data, variables, answer)));
      if (isLast || !onlineManager.isOnline()) refreshTouched();
    },
    onError: (error, variables, _context, { mutationKey }) => {
      // It belongs to a session that is over, and the one that is open now has nothing to fetch.
      if (error instanceof SessionChangedError) return;
      // The person may be in another household now, which this phone has yet to learn.
      (['family', ...changeOf(mutationKey).changes(variables)] as const).forEach((resource) => touched.add(resource));
      refreshTouched();
    },
  });
  client.getMutationCache().subscribe((event) => {
    if (event.type !== 'updated' || event.mutation.options.mutationKey?.[0] !== KEY) return;
    // Nobody asks about a saved one, and every next change would look through all of them.
    if (event.mutation.state.status === 'success') client.getMutationCache().remove(event.mutation);
    // It may take long before this one is saved, and what the earlier ones touched should not wait for it.
    if (event.action.type === 'failed') refreshTouched();
  });
}

/** Changes that the server has not confirmed yet, the oldest first. */
export const useWaitingChanges = () =>
  useMutationState({
    filters: { mutationKey: [KEY], status: 'pending' },
    select: describe,
  });

const asItIs = <Data>(data: Data) => data;

/** `useQuery` for data that can be changed without a connection. `arrange` puts it in order after the changes. */
export function useQueryWithChanges<Data, Key extends QueryKey>(
  options: UseQueryOptions<Data, DefaultError, Data, Key>,
  arrange: (data: Data) => Data = asItIs
) {
  const waiting = useMutationState({ filters: { predicate: waitingIn(options.queryKey) }, select: describe });
  return useQuery({
    ...options,
    select: (data: Data) => arrange(withChanges(data, waiting)),
  });
}

/** The first refused change that nobody has seen yet. `thing` is its name, e.g. "masło", when the phone knew it. */
export function useFailedChange() {
  const client = useQueryClient();
  const [failed] = useMutationState({
    filters: { mutationKey: [KEY], status: 'error' },
    select: (mutation) => mutation,
  });
  if (!failed) return null;
  return {
    error: failed.state.error!,
    thing: (failed.state.context as Origin | undefined)?.thing ?? null,
    dismiss: () => client.getMutationCache().remove(failed),
  };
}

/** After moving to another household. A refused change stays, because the person still has to learn about it. */
export function forgetChanges(client: QueryClient) {
  const cache = client.getMutationCache();
  cache.getAll().filter((mutation) => !isRefused(mutation)).forEach((mutation) => cache.remove(mutation));
}

/** Moving to another household would leave waiting changes behind. */
export function assertNothingWaiting(client: QueryClient) {
  if (client.getMutationCache().getAll().some(isWaiting)) throw new ApiError(409, { base: ['waiting_changes'] });
}

/** Closed until the saved changes are read. */
const createGate = () => {
  let open!: () => void;
  const opening = new Promise<void>((done) => (open = done));
  return { opening, open, isOpen: false };
};
let gate = createGate();

/** Whose changes are in memory now. Each opening is another one, also for the same owner. */
let opened: { owner: string; stopSaving: () => void } | null = null;

const WAITING = 'fenne-v2-changes-';
const REFUSED = 'fenne-v2-refused-';
const waitingKey = (owner: string) => WAITING + owner;
/** Refused changes belong to the person and go with them to another household. */
const refusedKey = (owner: string) => REFUSED + owner.split('-')[0];

/** Everything that touches the disk goes one after another. */
let writing: Promise<unknown> = Promise.resolve();
const inOrder = <Result>(task: () => Promise<Result>) => {
  const result = writing.then(task);
  writing = result.catch(console.error);
  return result;
};
/** What is on the disk for sure, so that the same is not written again. */
const written = new Map<string, string>();

/** For an account that is gone, so nobody will ever send them. Other people who use this phone keep theirs. */
export const forgetSavedChanges = (personId: number) =>
  inOrder(async () => {
    const names = await AsyncStorage.getAllKeys();
    const theirs = names.filter((name) => name.startsWith(waitingKey(`${personId}-`)) || name === refusedKey(`${personId}`));
    theirs.forEach((name) => written.delete(name));
    await AsyncStorage.multiRemove(theirs);
  });

type SavedChanges = DehydratedState['mutations'];

/** `owner` is "person-household". Reads their changes, sends them and keeps the copy on disk up to date. */
export async function openChanges(client: QueryClient, owner: string) {
  if (opened?.owner === owner) return;
  closeChanges();
  const opening = (opened = { owner, stopSaving: () => {} });

  const saved = await inOrder(() => Promise.all([read(refusedKey(owner)), read(waitingKey(owner))])).catch(() => null);
  if (opened !== opening) return;
  if (saved) {
    restoreRefused(client, saved[0]);
    restoreWaiting(client, saved[1]);
  }
  gate.isOpen = true;
  gate.open();
  // The disk may still have changes that nobody could read. Writing over them would lose them for good.
  if (!saved) return;

  const save = () => {
    // Taken now: by the time an earlier write ends, the session and its changes may be gone.
    const [refusedNow, waitingNow] = [copy(client, isRefused), copy(client, isWaiting)];
    void inOrder(async () => {
      // The refused ones first, so that a change is never on neither of the lists.
      await write(refusedKey(owner), refusedNow);
      await write(waitingKey(owner), waitingNow);
    }).catch(() => {});
  };
  opening.stopSaving = client.getMutationCache().subscribe(({ type, mutation }) => {
    if ((type === 'updated' || type === 'removed') && mutation?.options.mutationKey?.[0] === KEY) save();
  });
  // Something may have been changed while the disk was being read.
  save();
  await client.resumePausedMutations();
}

/** Call it before clearing the cache. The changes stay on disk until the same person is back in the same household. */
export function closeChanges() {
  opened?.stopSaving();
  opened = null;
  if (gate.isOpen) gate = createGate();
}

async function write(key: string, value: string) {
  if (written.get(key) === value) return;
  written.delete(key);
  await AsyncStorage.setItem(key, value);
  written.set(key, value);
}

const READ_TRIES = 4;

async function read(key: string): Promise<SavedChanges> {
  const saved = await readText(key);
  if (!saved) return [];
  written.set(key, saved);
  try {
    return JSON.parse(saved);
  } catch (error) {
    // It will never be readable, and new changes still have to be saved and sent.
    console.error(error);
    return [];
  }
}

async function readText(key: string, triesLeft = READ_TRIES): Promise<string | null> {
  try {
    return await AsyncStorage.getItem(key);
  } catch (error) {
    if (triesLeft === 1) throw error;
    await new Promise((done) => setTimeout(done, 500));
    return readText(key, triesLeft - 1);
  }
}

const copy = (client: QueryClient, shouldDehydrateMutation: typeof isWaiting) =>
  JSON.stringify(dehydrate(client, { shouldDehydrateQuery: () => false, shouldDehydrateMutation }).mutations);

function restoreWaiting(client: QueryClient, saved: SavedChanges) {
  const cache = client.getMutationCache();
  // They go in the order in which they are in the cache, so what was done during the reading goes in again, behind the
  // saved ones. The copy has its own `variables`, by which a change already on its way sees that it is not needed.
  const sinceStart: SavedChanges = JSON.parse(copy(client, isWaiting));
  const mutations = [...saved, ...sinceStart]
    .filter(({ mutationKey }) => registered.has(mutationKey?.[1] as string))
    // TanStack resumes only paused mutations, and this one may have been cut off while it was being sent.
    .map((mutation) => ({ ...mutation, state: { ...mutation.state, isPaused: true } }));
  notifyManager.batch(() => {
    cache.getAll().filter(isWaiting).forEach((mutation) => cache.remove(mutation));
    hydrate(client, { queries: [], mutations });
  });
}

function restoreRefused(client: QueryClient, saved: SavedChanges) {
  // After moving to another household they are still in memory.
  const idOf = ({ submittedAt, variables }: SavedChanges[number]['state']) => hashKey([submittedAt, variables]);
  const known = new Set(client.getMutationCache().getAll().filter(isRefused).map(({ state }) => idOf(state)));
  const mutations = saved
    .filter(({ state }) => !known.has(idOf(state)))
    .map((mutation) => {
      // On disk an error is a plain object.
      const { status, errors, ...rest } = mutation.state.error as ApiError;
      const error = Object.assign(new ApiError(status, errors), rest);
      return { ...mutation, state: { ...mutation.state, error, failureReason: error } };
    });
  hydrate(client, { queries: [], mutations });
}
