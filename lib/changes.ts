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

type Change<Data, Variables, Answer = unknown> = {
  name: string;
  queryKey: QueryKey;
  changes: (variables: Variables) => Resource[];
  send: (variables: Variables, householdId?: number) => Promise<Answer>;
  apply: (data: Data, variables: Variables) => Data;
  keep?: (data: Data, variables: Variables, answer: Answer) => Data;
  nameOf: (data: Data | undefined, variables: Variables) => string | undefined;
};

type Origin = {
  householdId?: number;
  thing?: string;
};

const KEY = 'change';
const MAX_CRASHES = 15;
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

const waitingIn = (queryKey: QueryKey) => (mutation: Mutation) =>
  isWaiting(mutation) && hashKey(changeOf(mutation.options.mutationKey).queryKey) === hashKey(queryKey);

const withChanges = <Data>(data: Data, waiting: Waiting[]) =>
  waiting.reduce((result, { name, variables }) => registered.get(name)!.apply(result, variables) as Data, data);

export function defineChange<Data, Variables, Answer = unknown>(change: Change<Data, Variables, Answer>) {
  registered.set(change.name, change);
  return change;
}

export function useChange<Data, Variables, Answer>(change: Change<Data, Variables, Answer>) {
  const client = useQueryClient();
  return (variables: Variables) => {
    const mutation = client.getMutationCache().build<unknown, DefaultError, Variables, unknown>(client, { mutationKey: [KEY, change.name] });
    mutation.execute(variables).catch(() => {});
  };
}

export function readWithChanges<Data>(client: QueryClient, queryKey: QueryKey, except?: unknown) {
  const data = client.getQueryData<Data>(queryKey);
  const waiting = client.getMutationCache().getAll().filter(waitingIn(queryKey)).filter(({ state }) => state.variables !== except);
  return data === undefined ? undefined : withChanges(data, waiting.map(describe));
}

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
      if (!isLast) stopFetching(client, ...touched);
      client.setQueryData(queryKey, (data: unknown) => (data === undefined ? data : keep(data, variables, answer)));
      if (isLast || !onlineManager.isOnline()) refreshTouched();
    },
    onError: (error, variables, _context, { mutationKey }) => {
      if (error instanceof SessionChangedError) return;
      (['family', ...changeOf(mutationKey).changes(variables)] as const).forEach((resource) => touched.add(resource));
      refreshTouched();
    },
  });
  client.getMutationCache().subscribe((event) => {
    if (event.type !== 'updated' || event.mutation.options.mutationKey?.[0] !== KEY) return;
    if (event.mutation.state.status === 'success') client.getMutationCache().remove(event.mutation);
    if (event.action.type === 'failed') refreshTouched();
  });
}

export const useWaitingChanges = () =>
  useMutationState({
    filters: { mutationKey: [KEY], status: 'pending' },
    select: describe,
  });

const asItIs = <Data>(data: Data) => data;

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

export function forgetChanges(client: QueryClient) {
  const cache = client.getMutationCache();
  cache.getAll().filter((mutation) => !isRefused(mutation)).forEach((mutation) => cache.remove(mutation));
}

export function assertNothingWaiting(client: QueryClient) {
  if (client.getMutationCache().getAll().some(isWaiting)) throw new ApiError(409, { base: ['waiting_changes'] });
}

const createGate = () => {
  let open!: () => void;
  const opening = new Promise<void>((done) => (open = done));
  return { opening, open, isOpen: false };
};
let gate = createGate();

let opened: { owner: string; stopSaving: () => void } | null = null;

const WAITING = 'fenne-v2-changes-';
const REFUSED = 'fenne-v2-refused-';
const waitingKey = (owner: string) => WAITING + owner;
const refusedKey = (owner: string) => REFUSED + owner.split('-')[0];

let writing: Promise<unknown> = Promise.resolve();
const inOrder = <Result>(task: () => Promise<Result>) => {
  const result = writing.then(task);
  writing = result.catch(console.error);
  return result;
};
const written = new Map<string, string>();

export const forgetSavedChanges = (personId: number) =>
  inOrder(async () => {
    const names = await AsyncStorage.getAllKeys();
    const theirs = names.filter((name) => name.startsWith(waitingKey(`${personId}-`)) || name === refusedKey(`${personId}`));
    theirs.forEach((name) => written.delete(name));
    await AsyncStorage.multiRemove(theirs);
  });

type SavedChanges = DehydratedState['mutations'];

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
  if (!saved) return;

  const save = () => {
    const [refusedNow, waitingNow] = [copy(client, isRefused), copy(client, isWaiting)];
    void inOrder(async () => {
      await write(refusedKey(owner), refusedNow);
      await write(waitingKey(owner), waitingNow);
    }).catch(() => {});
  };
  opening.stopSaving = client.getMutationCache().subscribe(({ type, mutation }) => {
    if ((type === 'updated' || type === 'removed') && mutation?.options.mutationKey?.[0] === KEY) save();
  });
  save();
  await client.resumePausedMutations();
}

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
  const sinceStart: SavedChanges = JSON.parse(copy(client, isWaiting));
  const mutations = [...saved, ...sinceStart]
    .filter(({ mutationKey }) => registered.has(mutationKey?.[1] as string))
    .map((mutation) => ({ ...mutation, state: { ...mutation.state, isPaused: true } }));
  notifyManager.batch(() => {
    cache.getAll().filter(isWaiting).forEach((mutation) => cache.remove(mutation));
    hydrate(client, { queries: [], mutations });
  });
}

function restoreRefused(client: QueryClient, saved: SavedChanges) {
  const idOf = ({ submittedAt, variables }: SavedChanges[number]['state']) => hashKey([submittedAt, variables]);
  const known = new Set(client.getMutationCache().getAll().filter(isRefused).map(({ state }) => idOf(state)));
  const mutations = saved
    .filter(({ state }) => !known.has(idOf(state)))
    .map((mutation) => {
      const { status, errors, ...rest } = mutation.state.error as ApiError;
      const error = Object.assign(new ApiError(status, errors), rest);
      return { ...mutation, state: { ...mutation.state, error, failureReason: error } };
    });
  hydrate(client, { queries: [], mutations });
}
