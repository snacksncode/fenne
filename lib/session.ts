import { hashKey, type QueryClient, type QueryKey } from '@tanstack/react-query';
import { createAsyncStoragePersister } from '@tanstack/query-async-storage-persister';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { atom, createStore } from 'jotai';
import * as Notifications from 'expo-notifications';
import * as SecureStore from 'expo-secure-store';
import type { HouseholdDTO } from '@/data/account';
import { keys } from '@/data/keys';
import { closeChanges, forgetChanges } from '@/lib/changes';
import { asyncStoragePersister, queryClient, TANSTACK_QUERY_CACHE_KEY, V1_CACHE_KEY } from '@/query-client';

export const TOKEN_KEY = 'ee3ad6fddfadb72';
export const HAS_LOGGED_IN_KEY = 'ff4f6ac0f731f';
const CACHE_SCOPE_KEY = 'session-cache-scope';
const CRASHED_KEY = 'fenne-v2-crashed';

type Session = {
  token: string | null;
  isLoading: boolean;
  hasEverLoggedIn: boolean;
  /** The server ended the last session, so the sign-in screen has to say why it is there. */
  hasExpired: boolean;
  cacheScope: string;
  revision: number;
};

export const sessionStore = createStore();
export const sessionAtom = atom<Session>({ token: null, isLoading: true, hasEverLoggedIn: false, hasExpired: false, cacheScope: '', revision: 0 });
export const getSession = () => sessionStore.get(sessionAtom);

let hydration: Promise<void> | undefined;
let storageWrite: Promise<unknown> = Promise.resolve();
/** A copy that was thrown away must not come back with a delayed save. */
let dataVersion = 0;
const newCacheScope = () => `${Date.now()}-${Math.random().toString(36).slice(2)}`;

// Credentials and cached data share one write queue, so old saves finish before a Session transition removes them.
function serializeStorage(write: () => Promise<void>) {
  const result = storageWrite.then(write, write);
  storageWrite = result.catch(() => {});
  return result;
}

/**
 * Cooking timers are in the cache that is being cleared, so nothing in the app could stop them any more. Only timers are
 * scheduled on the phone. A failure must not keep anybody signed in.
 */
async function silencePhone() {
  try {
    await Notifications.cancelAllScheduledNotificationsAsync();
    await Notifications.dismissAllNotificationsAsync();
  } catch (error) {
    console.error(error);
  }
}

export function hydrateSession() {
  if (hydration) return hydration;
  const revision = getSession().revision;
  hydration = (async () => {
    try {
      const [token, hasLoggedIn, savedScope] = await Promise.all([
        SecureStore.getItemAsync(TOKEN_KEY),
        SecureStore.getItemAsync(HAS_LOGGED_IN_KEY),
        SecureStore.getItemAsync(CACHE_SCOPE_KEY),
      ]);
      void AsyncStorage.removeItem(V1_CACHE_KEY);
      await forgetDataAfterCrash().catch(console.error);
      const cacheScope = savedScope ?? newCacheScope();
      // Without it the next start only fetches everything again, which is no reason to ask for signing in.
      if (savedScope === null) {
        await serializeStorage(() => SecureStore.setItemAsync(CACHE_SCOPE_KEY, cacheScope)).catch(console.error);
      }
      if (getSession().revision === revision) {
        sessionStore.set(sessionAtom, { token, hasEverLoggedIn: !!hasLoggedIn, hasExpired: false, cacheScope, isLoading: false, revision });
      }
    } catch {
      // Fail closed when secure storage is unavailable, while allowing the sign-in screen to load.
      if (getSession().revision === revision) {
        sessionStore.set(sessionAtom, { ...getSession(), token: null, isLoading: false });
      }
    }
  })();
  return hydration;
}

export async function setSessionToken(token: string) {
  await hydrateSession();
  const revision = getSession().revision + 1;
  const cacheScope = newCacheScope();
  sessionStore.set(sessionAtom, { ...getSession(), token: null, revision });
  closeChanges();
  const silence = silencePhone();
  await serializeStorage(async () => {
    await silence;
    await queryClient.cancelQueries();
    queryClient.clear();
    await asyncStoragePersister.removeClient();
    await SecureStore.deleteItemAsync(TOKEN_KEY);
    await SecureStore.setItemAsync(HAS_LOGGED_IN_KEY, 'true');
    await SecureStore.setItemAsync(CACHE_SCOPE_KEY, cacheScope);
    await SecureStore.setItemAsync(TOKEN_KEY, token);
  });
  if (getSession().revision === revision) {
    sessionStore.set(sessionAtom, { token, cacheScope, revision, hasEverLoggedIn: true, hasExpired: false, isLoading: false });
  }
}

export const signOut = () => endSession(false);

/** After deleting the account. There is nothing to sign in to, so the next start offers all the ways in. */
export async function forgetAccount() {
  sessionStore.set(sessionAtom, { ...getSession(), hasEverLoggedIn: false });
  await signOut();
  await SecureStore.deleteItemAsync(HAS_LOGGED_IN_KEY);
}

/** After a 401. The token keeps an old request from signing out a newer session. */
export async function expireSession(token: string) {
  if (getSession().token === token) await endSession(true);
}

async function endSession(hasExpired: boolean) {
  const current = getSession();
  sessionStore.set(sessionAtom, {
    ...current, token: null, hasExpired, cacheScope: '', isLoading: false, revision: current.revision + 1,
  });
  closeChanges();
  const silence = silencePhone();
  await serializeStorage(async () => {
    await queryClient.cancelQueries();
    queryClient.clear();
    await Promise.all([
      silence,
      asyncStoragePersister.removeClient(),
      SecureStore.deleteItemAsync(TOKEN_KEY),
      SecureStore.deleteItemAsync(CACHE_SCOPE_KEY),
    ]);
  });
}

/** The person is in another household now: nothing from the old one may stay. */
export const changeHousehold = (client: QueryClient, household: HouseholdDTO) =>
  changeScope(client, keys.family, household);

/** `key` holds the data that names the household. */
async function changeScope(client: QueryClient, key: QueryKey, data: unknown) {
  const current = getSession();
  const revision = current.revision + 1;
  const cacheScope = newCacheScope();
  sessionStore.set(sessionAtom, { ...current, revision });
  const familyQueries = { predicate: (query: { queryKey: QueryKey }) => hashKey(query.queryKey) !== hashKey(key) };
  closeChanges();
  const silence = silencePhone();
  await serializeStorage(async () => {
    await silence;
    await client.cancelQueries(familyQueries);
    forgetChanges(client);
    client.removeQueries(familyQueries);
    await asyncStoragePersister.removeClient();
    await SecureStore.setItemAsync(CACHE_SCOPE_KEY, cacheScope);
  });
  if (getSession().revision !== revision) return;
  // Publish the new Family before remounting scoped query observers; otherwise
  // the new current-user fetch could discover the same transition again.
  client.setQueryData(key, data);
  sessionStore.set(sessionAtom, { ...getSession(), cacheScope });
}

/** Until the app has run well again. When it is closed before that, the next start does not read the saved data. */
export const rememberCrash = () => AsyncStorage.setItem(CRASHED_KEY, 'true').catch(console.error);
export const forgetCrash = () => AsyncStorage.removeItem(CRASHED_KEY).catch(console.error);

async function forgetDataAfterCrash() {
  if (!(await AsyncStorage.getItem(CRASHED_KEY))) return;
  await asyncStoragePersister.removeClient();
  await AsyncStorage.removeItem(CRASHED_KEY);
}

/**
 * Everything that came from the server, in memory and on disk, so that it is fetched again. The person stays signed in
 * and waiting changes stay, because lib/changes.ts keeps them apart.
 */
export async function forgetServerData() {
  // Not a new revision: that would end requests, and a change that is just being sent could be lost.
  dataVersion++;
  await serializeStorage(async () => {
    await queryClient.cancelQueries();
    queryClient.removeQueries();
    await asyncStoragePersister.removeClient();
  });
}

/** Guard at the storage adapter, including writes delayed by the persister's throttle. */
export function createSessionPersister(cacheScope: string) {
  const revision = getSession().revision;
  const version = dataVersion;
  const isCurrent = () =>
    !!getSession().token && getSession().cacheScope === cacheScope && getSession().revision === revision && version === dataVersion;
  return createAsyncStoragePersister({
    key: TANSTACK_QUERY_CACHE_KEY,
    storage: {
      getItem: async (key) => {
        if (!isCurrent()) return null;
        const value = await AsyncStorage.getItem(key);
        return isCurrent() ? value : null;
      },
      setItem: (key, value) => serializeStorage(async () => { if (isCurrent()) await AsyncStorage.setItem(key, value); }),
      removeItem: (key) => serializeStorage(async () => { if (isCurrent()) await AsyncStorage.removeItem(key); }),
    },
  });
}
