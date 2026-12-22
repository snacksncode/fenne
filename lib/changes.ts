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
 *   `MAX_CRASHES` times, ends the change, so that the next ones can go, and `useFailedChange` tells why.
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
type Origin = { householdId?: number };

const KEY = 'change';
const MAX_CRASHES = 5;
const registered = new Map<string, Change<any, any>>();

const isWaiting = (mutation: Mutation<any, any, any, any>) =>
  mutation.options.mutationKey?.[0] === KEY && mutation.state.status === 'pending';

const changeOf = (mutationKey: QueryKey | undefined) => registered.get(mutationKey?.[1] as string)!;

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
    retry: (_count, error) => !isFinalError(error),
    retryDelay: (count) => Math.min(1000 * 2 ** count, 30_000),
    onMutate: (): Origin => ({ householdId: client.getQueryData<{ id: number }>(keys.family)?.id }),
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
    select: ({ options, state }) => ({ name: options.mutationKey?.[1] as string, variables: state.variables }),
  });

/** `useQuery` for data that can be changed without a connection. */
export function useQueryWithChanges<Data, Key extends QueryKey>(options: UseQueryOptions<Data, DefaultError, Data, Key>) {
  const waiting = useWaitingChanges();
  const queryHash = hashKey(options.queryKey);
  return useQuery({
    ...options,
    select: (data: Data) =>
      waiting.reduce((result, { name, variables }) => {
        const change = registered.get(name);
        return change && hashKey(change.queryKey) === queryHash ? change.apply(result, variables) : result;
      }, data),
  });
}

/** The first refused change that nobody has seen yet. */
export function useFailedChange() {
  const client = useQueryClient();
  const [failed] = useMutationState({
    filters: { mutationKey: [KEY], status: 'error' },
    select: (mutation) => mutation,
  });
  if (!failed) return null;
  return { error: failed.state.error!, dismiss: () => client.getMutationCache().remove(failed) };
}

/** After moving to another household. A refused change stays, because the person still has to learn about it. */
export function forgetChanges(client: QueryClient) {
  const cache = client.getMutationCache();
  cache.getAll().filter(({ state }) => !(state.error instanceof ApiError)).forEach((mutation) => cache.remove(mutation));
}

/** Moving to another household would leave waiting changes behind. */
export function assertNothingWaiting(client: QueryClient) {
  if (client.getMutationCache().getAll().some(isWaiting)) throw new ApiError(409, { base: ['waiting_changes'] });
}

let openOwner: string | null = null;
let stopSaving = () => {};
let writing: Promise<unknown> = Promise.resolve();

const storageKey = (owner: string) => `fenne-v2-changes-${owner}`;

/** Reads the changes of one person in one household, sends them and keeps their copy on disk up to date. */
export async function openChanges(client: QueryClient, owner: string) {
  if (openOwner === owner) return;
  closeChanges();
  openOwner = owner;

  await writing;
  const saved = await AsyncStorage.getItem(storageKey(owner));
  if (openOwner !== owner) return;
  if (saved) restore(client, JSON.parse(saved));

  const save = () => {
    // Taken now: by the time an earlier write ends, the session and its changes may be gone.
    const { mutations } = dehydrate(client, { shouldDehydrateQuery: () => false, shouldDehydrateMutation: isWaiting });
    const value = JSON.stringify(mutations);
    writing = writing.then(() => AsyncStorage.setItem(storageKey(owner), value)).catch(console.error);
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

function restore(client: QueryClient, saved: DehydratedState['mutations']) {
  const mutations = saved
    .filter(({ mutationKey }) => registered.has(mutationKey?.[1] as string))
    // TanStack resumes only paused mutations, and this one may have been cut off while it was being sent.
    .map((mutation) => ({ ...mutation, state: { ...mutation.state, isPaused: true } }));
  hydrate(client, { queries: [], mutations });
}
