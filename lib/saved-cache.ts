import AsyncStorage from '@react-native-async-storage/async-storage';
import type { Query } from '@tanstack/react-query';
import type { PersistedClient, Persister } from '@tanstack/react-query-persist-client';
import { keys } from '@/data/keys';

/**
 * What the screens show at once after the start, before the server answers. The catalogue is larger than most of the rest
 * and hardly ever changes, so it has a place of its own and is written only when it is a new one.
 */
const KEY = 'fenne-v2-queries';
const CATALOG_KEY = 'fenne-v2-catalog';

const WEEK_IN_MS = 1000 * 60 * 60 * 24 * 7;
/** Ticking off a whole list is one or two writes and not one for every tick. */
const WRITE_AFTER = 5000;

/** Raise it when the server starts to answer with another shape of data, so that no screen is drawn from the old one. */
const SHAPE = 4;

export const savedCacheOptions = (scope: string) => ({
  buster: `${scope}-${SHAPE}`,
  maxAge: WEEK_IN_MS,
  dehydrateOptions: { shouldDehydrateQuery: isWorthSaving, shouldDehydrateMutation: () => false },
});

/** Without a connection what was read before is still there, only marked as failed. It is saved too, or the next start would have nothing to show. Every day has its own "meals from today on" and every seen month stays too. Once nobody has asked for them for a week, they go. */
function isWorthSaving({ queryKey: [, resource, from], state }: Query) {
  if (state.data === undefined) return false;
  return resource !== 'meals' || (from !== 'suggestion' && state.dataUpdatedAt > Date.now() - WEEK_IN_MS);
}

type SavedQuery = PersistedClient['clientState']['queries'][number];
/** As it was read, without what has failed since then. */
const asRead = (query: SavedQuery): SavedQuery => ({ ...query, state: { ...query.state, status: 'success', error: null, fetchFailureCount: 0, fetchFailureReason: null } });
const isCatalog = ({ queryKey }: SavedQuery) => queryKey[1] === keys.catalog[1];

type Saved = readonly [queries: string | null, catalog: string | null];
const NOTHING: Saved = [null, null];
const read = (): Promise<Saved> => Promise.all([AsyncStorage.getItem(KEY), AsyncStorage.getItem(CATALOG_KEY)]);

/** What the next restore gets instead of reading the disk. */
let ahead: Promise<Saved> | undefined;
/** Together with the credentials, before anybody knows whether they allow to use it. */
export const readAhead = () => {
  ahead = read().catch(() => NOTHING);
};

let flushOpen = async () => {};
/** For when the app may be closed in a moment. */
export const flushSavedCache = () => flushOpen();

/** `isCurrent` guards a cache that belongs to somebody who has signed out in the meantime, `write` puts writes in one queue. */
export function createSavedCache(isCurrent: () => boolean, write: (task: () => Promise<void>) => Promise<void>): Persister {
  let next: PersistedClient | undefined;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let savedCatalog: unknown;

  const save = async () => {
    clearTimeout(timer);
    timer = undefined;
    if (!next || !isCurrent()) return;
    const { clientState, ...client } = next;
    next = undefined;
    const queries = clientState.queries.map(asRead);
    const catalog = queries.find(isCatalog);
    const rest = JSON.stringify({ ...client, clientState: { ...clientState, queries: queries.filter((query) => !isCatalog(query)) } });
    await write(async () => {
      if (!isCurrent()) return;
      if (catalog && catalog.state.data !== savedCatalog) {
        await AsyncStorage.setItem(CATALOG_KEY, JSON.stringify(catalog));
        savedCatalog = catalog.state.data;
      }
      await AsyncStorage.setItem(KEY, rest);
    }).catch(console.error);
  };
  flushOpen = save;

  return {
    persistClient: (client) => {
      next = client;
      // Making the text of it takes a moment, so not while somebody writes or moves something.
      timer ??= setTimeout(() => requestIdleCallback(() => void save()), WRITE_AFTER);
    },
    restoreClient: async () => {
      if (!isCurrent()) return;
      const reading = ahead ?? read();
      ahead = undefined;
      const [saved, savedCatalogue] = await reading;
      if (!saved || !isCurrent()) return;
      const client = JSON.parse(saved) as PersistedClient;
      if (savedCatalogue) {
        const catalog = JSON.parse(savedCatalogue) as SavedQuery;
        savedCatalog = catalog.state.data;
        client.clientState.queries.push(catalog);
      }
      return client;
    },
    removeClient: () => write(removeSavedCache),
  };
}

export async function removeSavedCache() {
  // Also when the disk refuses.
  ahead = Promise.resolve(NOTHING);
  await Promise.all([AsyncStorage.removeItem(KEY), AsyncStorage.removeItem(CATALOG_KEY)]);
}
