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
};

/**
 * Finds products of the household and of the catalogue on the phone, by any of their names. Those chosen before come
 * first, the most often chosen at the top. Those found only by a part of
 * another of their names come after the names that can be seen.
 */
export function createProductSearch({ products, catalog, language }: {
  products: ProductDTO[];
  catalog: CatalogDTO | undefined;
  language: string;
}) {
  const catalogued = new Map(catalog?.produkty.map((entry) => [entry.id, entry]));
  const entries = products.map(({ id, name, names, aisle, unit, pack_size, catalog_id, picks_count, last_bought_at }) =>
    toEntry({ id, name, aisle, unit, pack_size }, [...names, ...catalogueNames(catalogued.get(catalog_id ?? ''))], picks_count, last_bought_at)
  );
  const owned = new Set(products.map(({ catalog_id }) => catalog_id));
  for (const entry of catalogued.values()) {
    if (owned.has(entry.id)) continue;
    const name = language === 'pl' ? entry.pl : entry.en;
    entries.push(toEntry({ id: null, name, aisle: entry.dzial, unit: entry.baza ?? 'szt.', pack_size: null }, catalogueNames(entry)));
  }
  const recent = sortBy(entries.filter(({ boughtAt }) => boughtAt), [({ boughtAt }) => boughtAt!, 'desc']);

  /** `typed` is what the written name stands for: a known product or, when `isNew`, one that saving will create. */
  function search(query: string): { options: ProductOption[]; typed: ProductOption | null; isNew: boolean } {
    const key = nameKey(query);
    if (!key) return { options: recent.slice(0, MOST_OPTIONS).map(({ option }) => option), typed: null, isNew: false };

    const tokens = toWords(key);
    const exact = entries.filter(({ names }) => names.includes(key));
    let found = entries.filter((entry) => matches(entry, tokens, startsWith));
    if (!found.length) found = entries.filter((entry) => matches(entry, tokens, startsAlmostWith));
    const isHidden = ({ names, words }: Entry) =>
      names.includes(key) || tokens.every((token) => words[0].some((word) => word.startsWith(token))) ? 0 : 1;
    const sorted = sortBy(found, isHidden, [({ picks }) => picks, 'desc'], (entry) => rank(entry, key), ({ option }) => (option.id === null ? 1 : 0));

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

function toEntry(option: ProductOption, otherNames: string[], picks = 0, boughtAt: string | null = null): Entry {
  const names = [...new Set([option.name, ...otherNames].map(nameKey))];
  return { option, picks, boughtAt, names, words: names.map(toWords) };
}

/** All words of the query have to be in one name, in any order. */
const matches = ({ words }: Entry, tokens: string[], fits: (word: string, token: string) => boolean) =>
  words.some((name) => tokens.every((token) => name.some((word) => fits(word, token))));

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

/** The whole name, the beginning of the shown name, a word of it, and then its other names. */
function rank({ names, words }: Entry, key: string) {
  if (names.includes(key)) return 0;
  if (names[0].startsWith(key)) return 1;
  return words[0].some((word) => word.startsWith(key)) ? 2 : 3;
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
