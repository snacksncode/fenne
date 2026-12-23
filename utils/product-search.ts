import type { ProductCatalog, ProductSearchResult, ProductSearchResultItem } from '@/api/types';
import type { ProductSearchContext } from '@/api/products';
import { sortBy } from 'remeda';
import type { CatalogDTO, ProductDTO, ProductOption } from '@/data/products';
import { createFuzzySearch } from './fuzzy-search';
import { nameKey } from './name-key';

const MOST_OPTIONS = 20;

type Entry = {
  option: ProductOption;
  picks: number;
  boughtAt: string | null;
  /** Keys of all its names, the shown one first, and the words of each. */
  names: string[];
  words: string[][];
  /** How many of them the household gave. The rest are from the catalogue. */
  given: number;
};

/**
 * Finds products of the household and of the catalogue on the phone, by any of their names, the best first. A name that
 * begins with what was written comes before one that has it further on, and only then what is chosen most often counts.
 */
export function createProductSearch({ products, catalog, language }: {
  products: ProductDTO[];
  catalog: CatalogDTO | undefined;
  language: string;
}) {
  const catalogued = new Map(catalog?.produkty.map((entry) => [entry.id, entry]));
  const entries = products.map(({ id, name, names, aisle, unit, pack_size, catalog_id, picks_count, last_bought_at }) =>
    toEntry({ id, name, aisle, unit, pack_size }, names, catalogueNames(catalogued.get(catalog_id ?? '')), picks_count, last_bought_at)
  );
  const owned = new Set(products.map(({ catalog_id }) => catalog_id));
  for (const entry of catalogued.values()) {
    if (owned.has(entry.id)) continue;
    const name = language === 'pl' ? entry.pl : entry.en;
    entries.push(toEntry({ id: null, name, aisle: entry.dzial, unit: entry.baza ?? 'szt.', pack_size: null }, [], catalogueNames(entry)));
  }
  const recent = sortBy(entries.filter(({ boughtAt }) => boughtAt), [({ boughtAt }) => boughtAt!, 'desc']);

  /** `typed` is what the written name stands for: a known product or, when `isNew`, one that saving will create. */
  function search(query: string): { options: ProductOption[]; typed: ProductOption | null; isNew: boolean } {
    const key = nameKey(query);
    if (!key) return { options: recent.slice(0, MOST_OPTIONS).map(({ option }) => option), typed: null, isNew: false };

    const tokens = toWords(key);
    const exact = entries.filter(({ names }) => names.includes(key));
    const find = (fits: Fits) => entries.map((entry) => ({ ...entry, place: placeOf(entry, key, tokens, fits) }));
    let found = find(startsWith).filter(({ place }) => place < NOWHERE);
    if (!found.length) found = find(startsAlmostWith).filter(({ place }) => place < NOWHERE);
    // "her" is herbata. A herring only when no name that can be seen fits.
    const isSeen = ({ place, names }: (typeof found)[number]) => place < IN_OTHER_NAME && !names.slice(1).includes(key);
    if (found.some(isSeen)) found = found.filter(({ place }) => place < IN_CATALOGUE);
    const sorted = sortBy(
      found,
      ({ place }) => place,
      [({ picks }) => picks, 'desc'],
      ({ names, words }) => (names.includes(key) ? 0 : words[0][0] === tokens[0] ? 1 : 2),
      ({ option }) => (option.id === null ? 1 : 0)
    );

    const known = exact.find(({ option }) => option.id !== null) ?? exact[0];
    return {
      options: sorted.slice(0, MOST_OPTIONS).map(({ option }) => option),
      typed: known?.option ?? { id: null, name: query.trim(), aisle: 'inne', unit: 'szt.', pack_size: null },
      isNew: !known,
    };
  }

  return { search };
}

const toWords = (key: string) => key.split(/[\s,()/-]+/).filter(Boolean);

const catalogueNames = (entry: CatalogDTO['produkty'][number] | undefined) =>
  entry ? [entry.pl, entry.en, ...entry.synonimy_pl, ...entry.synonimy_en] : [];

function toEntry(option: ProductOption, given: string[], others: string[], picks = 0, boughtAt: string | null = null): Entry {
  const own = new Set([option.name, ...given].map(nameKey));
  const names = [...new Set([...own, ...others.map(nameKey)])];
  return { option, picks, boughtAt, names, words: names.map(toWords), given: own.size };
}

type Fits = (word: string, token: string) => boolean;

const [AT_START, FURTHER, IN_OTHER_NAME, IN_CATALOGUE, NOWHERE] = [0, 1, 2, 3, 4];

/** Where what was written is found. All its words have to be in one name, in any order. */
function placeOf({ option, names, words, given }: Entry, key: string, tokens: string[], fits: Fits) {
  const isIn = (name: string[]) => tokens.every((token) => name.some((word) => fits(word, token)));
  if (isIn(words[0])) return fits(words[0][0], tokens[0]) ? AT_START : FURTHER;
  // Written in full, it is that very product, whatever the household calls it.
  if (names.includes(key)) return option.id === null ? IN_OTHER_NAME : AT_START;
  if (words.slice(1, given).some(isIn)) return IN_OTHER_NAME;
  return words.slice(given).some(isIn) ? IN_CATALOGUE : NOWHERE;
}

const startsWith = (word: string, token: string) => word.startsWith(token);

/** With one letter wrong, missing, added or swapped with the next one. The first letter has to be right. */
function startsAlmostWith(word: string, token: string) {
  if (word.startsWith(token)) return true;
  if (token.length < 4 || word[0] !== token[0]) return false;
  let i = 1;
  while (word[i] === token[i]) i++;
  const rest = token.slice(i + 1);
  return (
    word.startsWith(rest, i + 1) ||
    word.startsWith(token.slice(i), i + 1) ||
    word.startsWith(rest, i) ||
    (word[i] === token[i + 1] && word[i + 1] === token[i] && word.startsWith(token.slice(i + 2), i + 2))
  );
}

// The search of V1, until its screens are gone.

const normalizeName = (name: string) => name.trim().toLowerCase();

export const createProductCatalogSearch = (catalog: ProductCatalog, context: ProductSearchContext) => {
  const names = new Set(catalog.products.map((product) => normalizeName(product.name)));
  const candidates: ProductSearchResultItem[] = catalog.products
    .filter((product) => context !== 'pantry' || !product.is_kitchen_basic)
    .map((product) => ({ ...product, type: 'product' }));
  if (context !== 'pantry') {
    candidates.push(...catalog.suggestions
      .filter((suggestion) => !names.has(normalizeName(suggestion.name)))
      .map((suggestion) => ({ ...suggestion, type: 'suggestion' as const })));
  }

  const index = createFuzzySearch({ items: candidates, getSearchTerms: (item) => [item.name] });
  const suggestionNames = new Set(catalog.suggestions.map((suggestion) => normalizeName(suggestion.name)));
  return {
    search: (query: string): ProductSearchResult => {
      if (!query.trim()) return { results: [], add_available: false };
      return {
        results: index.search(query).items.slice(0, 10),
        add_available: context !== 'pantry' && !names.has(normalizeName(query)) &&
          !suggestionNames.has(normalizeName(query)),
      };
    },
  };
};
