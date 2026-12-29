import AsyncStorage from '@react-native-async-storage/async-storage';
import type { Query } from '@tanstack/react-query';
import type { PersistedClient, Persister } from '@tanstack/react-query-persist-client';
import { keys } from '@/data/keys';

const KEY = 'fenne-v2-queries';
const CATALOG_KEY = 'fenne-v2-catalog';

const WEEK_IN_MS = 1000 * 60 * 60 * 24 * 7;
const WRITE_AFTER = 5000;

const SHAPE = 4;

export const savedCacheOptions = (scope: string) => ({
  buster: `${scope}-${SHAPE}`,
  maxAge: WEEK_IN_MS,
  dehydrateOptions: { shouldDehydrateQuery: isWorthSaving, shouldDehydrateMutation: () => false },
});

function isWorthSaving({ queryKey: [, resource, from], state }: Query) {
  if (state.data === undefined) return false;
  return resource !== 'meals' || (from !== 'suggestion' && state.dataUpdatedAt > Date.now() - WEEK_IN_MS);
}

type SavedQuery = PersistedClient['clientState']['queries'][number];
const asRead = (query: SavedQuery): SavedQuery => ({ ...query, state: { ...query.state, status: 'success', error: null, fetchFailureCount: 0, fetchFailureReason: null } });
const isCatalog = ({ queryKey }: SavedQuery) => queryKey[1] === keys.catalog[1];

type Saved = readonly [queries: string | null, catalog: string | null];
const NOTHING: Saved = [null, null];
const read = (): Promise<Saved> => Promise.all([AsyncStorage.getItem(KEY), AsyncStorage.getItem(CATALOG_KEY)]);

let ahead: Promise<Saved> | undefined;
export const readAhead = () => {
  ahead = read().catch(() => NOTHING);
};

let flushOpen = async () => {};
export const flushSavedCache = () => flushOpen();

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
  ahead = Promise.resolve(NOTHING);
  await Promise.all([AsyncStorage.removeItem(KEY), AsyncStorage.removeItem(CATALOG_KEY)]);
}
