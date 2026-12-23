import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  dehydrate,
  hashKey,
  hydrate,
  useMutation,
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
import { keys, refresh, type Resource } from '@/data/keys';
import { ApiError, isFinalError, RepeatedCrashError, SessionChangedError } from '@/lib/errors';

/**
 * The queue of changes that also work without a connection.
 *
 * - Every unfinished change is on disk, also while it is being sent, and starts again with the app.
 * - Changes go one at a time, in the order they were made.
 * - A lost connection and a busy or restarting server are waited for without a limit. A 4xx, or a 500 repeated
 *   `MAX_CRASHES` times, ends the change, so that the next ones can go. `useFailedChange` tells what was not saved
 *   and why, also after a restart, until the person has seen it.
 * - The cache holds only what the server said. `useQueryWithChanges` adds waiting changes on top, so a refused
 *   change disappears from the screen by itself and a refresh never hides a waiting one.
 *
 * - A change remembers the household it was made in. The server refuses it when the person has been moved since then.
 *
 * A change can reach the server twice, so `variables` must hold everything that makes it repeatable: ids and the
 * time are chosen before it enters the queue, and values are complete ("set 3", not "add 1").
 */
type Change<Data, Variables> = {
  /** Saved on phones with the waiting changes. Never rename it. */
  name: string;
  /** The data in which the change is visible before the server confirms it. */
  queryKey: QueryKey;
  /** What it changes on the server. */
  changes: Resource[];
  /** Has to use `apiFor(householdId)`. The household is missing only when the phone did not know it yet. */
  send: (variables: Variables, householdId?: number) => Promise<unknown>;
  /** Must give the same result when the data already contains the change. */
  apply: (data: Data, variables: Variables) => Data;
};

/** Saved with every change. */
type Origin = {
  householdId?: number;
  /** What was changed, e.g. "masło". Taken at once, because later it may be gone from the data. */
  thing?: string;
};

/** What the list and "W domu" are made of. */
type Row = { id?: string; joined_ids?: string[]; label?: string | null; product: { id: number | null; name: string } };

const KEY = 'change';
/** About five minutes, enough for a server to restart or get well again. */
const MAX_CRASHES = 15;
const registered = new Map<string, Change<any, any>>();

const isWaiting = (mutation: Mutation<any, any, any, any>) =>
  mutation.options.mutationKey?.[0] === KEY && mutation.state.status === 'pending';

const isRefused = (mutation: Mutation<any, any, any, any>) =>
  mutation.options.mutationKey?.[0] === KEY && mutation.state.error instanceof ApiError;

const changeOf = (mutationKey: QueryKey | undefined) => registered.get(mutationKey?.[1] as string)!;

type Waiting = { name: string; variables: unknown };
const describe = ({ options, state }: Mutation<any, any, any, any>): Waiting => ({
  name: options.mutationKey?.[1] as string,
  variables: state.variables,
});

const withChanges = <Data>(data: Data, queryHash: string, waiting: Waiting[]) =>
  waiting.reduce((result, { name, variables }) => {
    const change = registered.get(name);
    return change && hashKey(change.queryKey) === queryHash ? change.apply(result, variables) : result;
  }, data);

/** The name of what a change is about, as the person saw it when making the change. */
function thingOf(client: QueryClient, variables: unknown) {
  const { id, product_id, product } = variables as { id?: string; product_id?: number; product?: { name: string } };
  if (product) return product.name.trim();

  const all = client.getMutationCache().getAll();
  const own = all.find(({ state }) => state.variables === variables);
  const { queryKey } = changeOf(own?.options.mutationKey);
  const earlier = all.filter((mutation) => mutation !== own && isWaiting(mutation)).map(describe);
  const rows = withChanges(client.getQueryData<Row[]>(queryKey) ?? [], hashKey(queryKey), earlier);
  const row = rows.find((row) =>
    id === undefined ? row.product.id === product_id : row.id === id || row.joined_ids?.includes(id)
  );
  return row && (row.label ?? row.product.name).trim();
}

/** Call it when a module loads, and load that module in app/_layout.tsx, before saved changes are read. */
export function defineChange<Data, Variables>(change: Change<Data, Variables>) {
  registered.set(change.name, change);
  return change;
}

export function useChange<Variables>(change: Change<any, Variables>) {
  return useMutation<unknown, DefaultError, Variables>({ mutationKey: [KEY, change.name] }).mutate;
}

/** Teaches a query client to send changes, including those read from disk. */
export function setUpChanges(client: QueryClient) {
  const crashes = new WeakMap<object, number>();
  client.setMutationDefaults([KEY], {
    scope: { id: KEY },
    networkMode: 'online',
    // A refused change waits until it is seen, however long that takes.
    gcTime: Infinity,
    retry: (_count, error) => !isFinalError(error),
    retryDelay: (count) => Math.min(1000 * 2 ** count, 30_000),
    onMutate: (variables: unknown): Origin => ({
      householdId: client.getQueryData<{ id: number }>(keys.family)?.id,
      thing: thingOf(client, variables),
    }),
    mutationFn: async (variables: unknown, { mutationKey }) => {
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
    onSuccess: (_answer, variables, _context, { mutationKey }) => {
      const { queryKey, apply, changes } = changeOf(mutationKey);
      // The change stops waiting before fresh data arrives, so until then the cache has to contain it.
      client.setQueryData(queryKey, (data: unknown) => (data === undefined ? data : apply(data, variables)));
      void refresh(client, ...changes);
    },
    onError: (_error, _variables, _context, { mutationKey }) => {
      // The person may be in another household now, which this phone has yet to learn.
      void refresh(client, 'family', ...changeOf(mutationKey).changes);
    },
  });
}

/** Changes that the server has not confirmed yet, the oldest first. */
export const useWaitingChanges = () =>
  useMutationState({
    filters: { mutationKey: [KEY], status: 'pending' },
    select: describe,
  });

/** `useQuery` for data that can be changed without a connection. `arrange` puts it in order after the changes. */
export function useQueryWithChanges<Data, Key extends QueryKey>(
  options: UseQueryOptions<Data, DefaultError, Data, Key>,
  arrange = (data: Data) => data
) {
  const waiting = useWaitingChanges();
  const queryHash = hashKey(options.queryKey);
  return useQuery({
    ...options,
    select: (data: Data) => arrange(withChanges(data, queryHash, waiting)),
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

let openOwner: string | null = null;
let stopSaving = () => {};
let writing: Promise<unknown> = Promise.resolve();

const waitingKey = (owner: string) => `fenne-v2-changes-${owner}`;
/** Refused changes belong to the person and go with them to another household. */
const refusedKey = (owner: string) => `fenne-v2-refused-${owner.split('-')[0]}`;

type SavedChanges = DehydratedState['mutations'];

/** `owner` is "person-household". Reads their changes, sends them and keeps the copy on disk up to date. */
export async function openChanges(client: QueryClient, owner: string) {
  if (openOwner === owner) return;
  closeChanges();
  openOwner = owner;

  await writing;
  const [refused, waiting] = await Promise.all([read(refusedKey(owner)), read(waitingKey(owner))]);
  if (openOwner !== owner) return;
  restoreRefused(client, refused);
  restoreWaiting(client, waiting);

  const save = () => {
    // Taken now: by the time an earlier write ends, the session and its changes may be gone.
    const values = [[refusedKey(owner), copy(client, isRefused)], [waitingKey(owner), copy(client, isWaiting)]];
    writing = writing
      .then(async () => {
        // The refused ones first, so that a change is never on neither of the lists.
        for (const [key, value] of values) await AsyncStorage.setItem(key, value);
      })
      .catch(console.error);
  };
  stopSaving = client.getMutationCache().subscribe(({ type, mutation }) => {
    if ((type === 'updated' || type === 'removed') && mutation?.options.mutationKey?.[0] === KEY) save();
  });
  save();
  await client.resumePausedMutations();
}

/** Call it before clearing the cache. The changes stay on disk until the same person is back in the same household. */
export function closeChanges() {
  openOwner = null;
  stopSaving();
  stopSaving = () => {};
}

async function read(key: string): Promise<SavedChanges> {
  const saved = await AsyncStorage.getItem(key);
  return saved ? JSON.parse(saved) : [];
}

const copy = (client: QueryClient, shouldDehydrateMutation: typeof isWaiting) =>
  JSON.stringify(dehydrate(client, { shouldDehydrateQuery: () => false, shouldDehydrateMutation }).mutations);

function restoreWaiting(client: QueryClient, saved: SavedChanges) {
  const mutations = saved
    .filter(({ mutationKey }) => registered.has(mutationKey?.[1] as string))
    // TanStack resumes only paused mutations, and this one may have been cut off while it was being sent.
    .map((mutation) => ({ ...mutation, state: { ...mutation.state, isPaused: true } }));
  hydrate(client, { queries: [], mutations });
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
