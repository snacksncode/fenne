import { hashKey, type QueryClient, type QueryKey } from '@tanstack/react-query';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { atom, createStore } from 'jotai';
import * as Notifications from 'expo-notifications';
import * as SecureStore from 'expo-secure-store';
import type { HouseholdDTO } from '@/data/account';
import { keys } from '@/data/keys';
import { closeChanges, forgetChanges, forgetSavedChanges } from '@/lib/changes';
import { createSavedCache, readAhead, removeSavedCache } from '@/lib/saved-cache';
import { queryClient } from '@/query-client';

export const TOKEN_KEY = 'ee3ad6fddfadb72';
const HAS_LOGGED_IN_KEY = 'ff4f6ac0f731f';
const CACHE_SCOPE_KEY = 'session-cache-scope';
const CRASHED_KEY = 'fenne-v2-crashed';
const V1_CACHE_KEY = 'TANSTACK_QUERY_CACHE_KEY';

type Session = {
  token: string | null;
  isLoading: boolean;
  hasEverLoggedIn: boolean;
  hasExpired: boolean;
  cacheScope: string;
  revision: number;
};

export const sessionStore = createStore();
export const sessionAtom = atom<Session>({ token: null, isLoading: true, hasEverLoggedIn: false, hasExpired: false, cacheScope: '', revision: 0 });
export const getSession = () => sessionStore.get(sessionAtom);

let hydration: Promise<void> | undefined;
let storageWrite: Promise<unknown> = Promise.resolve();
let dataVersion = 0;
const newCacheScope = () => `${Date.now()}-${Math.random().toString(36).slice(2)}`;

function serializeStorage(write: () => Promise<void>) {
  const result = storageWrite.then(write, write);
  storageWrite = result.catch(() => {});
  return result;
}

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
    readAhead();
    const crash = hasCrashed();
    try {
      const [token, hasLoggedIn, savedScope] = await Promise.all([
        SecureStore.getItemAsync(TOKEN_KEY),
        SecureStore.getItemAsync(HAS_LOGGED_IN_KEY),
        SecureStore.getItemAsync(CACHE_SCOPE_KEY),
      ]);
      void AsyncStorage.removeItem(V1_CACHE_KEY);
      if (await crash) await forgetDataAfterCrash().catch(console.error);
      const cacheScope = savedScope ?? newCacheScope();
      if (savedScope === null) {
        await serializeStorage(() => SecureStore.setItemAsync(CACHE_SCOPE_KEY, cacheScope)).catch(console.error);
      }
      if (getSession().revision === revision) {
        sessionStore.set(sessionAtom, { token, hasEverLoggedIn: !!hasLoggedIn, hasExpired: false, cacheScope, isLoading: false, revision });
      }
    } catch {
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
    await removeSavedCache();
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

export async function forgetAccount() {
  const personId = queryClient.getQueryData<{ id: number }>(keys.me)?.id;
  sessionStore.set(sessionAtom, { ...getSession(), hasEverLoggedIn: false });
  await signOut();
  await Promise.all([SecureStore.deleteItemAsync(HAS_LOGGED_IN_KEY), personId !== undefined && forgetSavedChanges(personId)]);
}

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
      removeSavedCache(),
      SecureStore.deleteItemAsync(TOKEN_KEY),
      SecureStore.deleteItemAsync(CACHE_SCOPE_KEY),
    ]);
  });
}

export const changeHousehold = (client: QueryClient, household: HouseholdDTO) =>
  changeScope(client, keys.family, household);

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
    await removeSavedCache();
    await SecureStore.setItemAsync(CACHE_SCOPE_KEY, cacheScope);
  });
  if (getSession().revision !== revision) return;
  client.setQueryData(key, data);
  sessionStore.set(sessionAtom, { ...getSession(), cacheScope });
}

export const rememberCrash = () => AsyncStorage.setItem(CRASHED_KEY, 'true').catch(console.error);
export const forgetCrash = () => AsyncStorage.removeItem(CRASHED_KEY).catch(console.error);

async function hasCrashed() {
  try {
    return !!(await AsyncStorage.getItem(CRASHED_KEY));
  } catch {
    return true;
  }
}

const forgetDataAfterCrash = () =>
  serializeStorage(async () => {
    await removeSavedCache();
    await AsyncStorage.removeItem(CRASHED_KEY);
  });

export async function forgetServerData() {
  dataVersion++;
  await serializeStorage(async () => {
    await queryClient.cancelQueries();
    queryClient.removeQueries();
    await removeSavedCache();
  });
}

export function createSessionPersister(cacheScope: string) {
  const revision = getSession().revision;
  const version = dataVersion;
  const isCurrent = () =>
    !!getSession().token && getSession().cacheScope === cacheScope && getSession().revision === revision && version === dataVersion;
  return createSavedCache(isCurrent, serializeStorage);
}
