import { OTHER } from '@/constants/aisles';
import { sortBy, uniqueBy } from 'remeda';
import type { CatalogDTO, ProductDTO, ProductOption } from '@/data/products';
import { inLanguage } from './in-language';
import { nameKey, wordsOf } from './name-key';
import { stemEnglish, stemKey, stemPolish } from './word-stem';

const MOST_OPTIONS = 20;
const MOST_ANSWERS = 100;

type Catalogued = CatalogDTO['produkty'][number];
/** Where a name comes from: the one that is shown, given by the household, or from the catalogue. */
type Kind = 'shown' | 'given' | 'main' | 'foreign' | 'hidden';
type Name = {
  kind: Kind;
  text: string;
  key: string;
  words: string[];
  /** Made when they are needed for the first time. */
  stems?: string[];
};
type Entry = { option: ProductOption; picks: number; boughtAt: string | null; names: Name[]; catalogued: Name[]; /** With which the words of its names begin. */ letters: Set<string> };
/** `name` is the one it was found by. */
type Found = { entry: Entry; place: number; name: Name };

/**
 * Finds products of the household and of the catalogue on the phone, by any of their names, the best first. The product
 * of the very name that was written comes first, also in another form, then what the household has already chosen, from the most often. Among the rest a name
 * that begins with what was written comes before one that has it further on, and what the household has before what it
 * does not. A product called "Milk" is just as well "Mleko" from the catalogue.
 */
export function createProductSearch({ products, catalog, language, isOwnOnly }: {
  products: ProductDTO[];
  catalog: CatalogDTO | undefined;
  language: string;
  /** Without products that the household does not have. */
  isOwnOnly?: boolean;
}) {
  const made = entriesIn(language);
  const catalogued = new Map(catalog?.produkty.map((entry) => [entry.id, entry]));
  const owned = new Set(products.map(({ catalog_id }) => catalog_id));
  const entries = [
    ...products.map((product) => made.ofProduct(product, catalogued.get(product.catalog_id ?? ''))),
    ...[...catalogued.values()].filter(({ id }) => !isOwnOnly && !owned.has(id)).map((entry) => made.ofCatalogue(entry)),
  ];
  const byLetter = new Map<string, Entry[]>();
  for (const entry of entries) {
    for (const letter of entry.letters) {
      const same = byLetter.get(letter);
      if (same) same.push(entry);
      else byLetter.set(letter, [entry]);
    }
  }
  /** The first letter is never forgiven, so everything else can be left out at once. */
  const mayBe = ([word]: string[]) => (word ? (byLetter.get(word[0]) ?? []) : entries);
  const recent = sortBy(entries.filter(({ boughtAt }) => boughtAt), [({ boughtAt }) => boughtAt!, 'desc']);

  /**
   * `typed` is what the written name stands for: a known product or, when `isNew`, one that saving will create. `meant`
   * also knows it in another form, so "miodu" is honey. `foundBy` has the other name of what does not show why it is here.
   */
  function searchFor(query: string): ProductSearch {
    const key = nameKey(query);
    if (!key) {
      const options = recent.slice(0, MOST_OPTIONS).map(({ option }) => option);
      return { options, foundBy: new Map(), typed: null, meant: null, isNew: false };
    }
    const forms = toForms(query);
    const find = (tokens: string[], fits: Fits) => mayBe(tokens).flatMap((entry) => placeOf(entry, { key, forms, tokens, fits }) ?? []);
    const tokens = wordsOf(key);
    let found = find(tokens, startsWith);
    if (!found.some(isSeen)) {
      const stemmed = [stemPolish, stemEnglish].map((stem) =>
        wordsOf(query.toLowerCase()).map((word) => nameKey(stem(word).length < 3 ? word : stem(word)))
      );
      found = nearest([...found, ...stemmed.flatMap((words) => find(words, startsWith))]);
    }
    if (!found.length) found = find(tokens, startsAlmostWith);
    // "Masło" is butter also where peanut butter is bought more often, and "jajek" are eggs.
    const known = plainest(mayBe(tokens), ({ key: name }) => name === key);
    const best = known ?? plainest(mayBe(tokens), (name) => isForm(name, forms));
    // "her" is herbata. A herring only when no name that can be seen fits.
    if (found.some((one) => isSeen(one) && !isHidden(one, key))) found = found.filter(({ place }) => place < IN_CATALOGUE);
    const first = best && placeOf(best, { key, forms, tokens, fits: startsWith });
    const others = sortBy(
      found.filter(({ entry }) => entry !== first?.entry),
      ({ place }) => place,
      ({ entry }) => (entry.option.id === null ? 1 : 0),
      [({ entry }) => entry.picks, 'desc'],
      ({ entry: { names } }) => (names.some((name) => name.key === key) ? 0 : names[0].words[0] === tokens[0] ? 1 : 2)
    );
    const sorted = (first ? [first, ...others] : others).slice(0, MOST_OPTIONS);

    return {
      options: sorted.map(({ entry }) => entry.option),
      foundBy: new Map(sorted.flatMap(({ entry, name }) => (name.kind === 'shown' ? [] : [[entry.option, name.text]]))),
      typed: known?.option ?? { id: null, name: query.trim(), aisle: OTHER, unit: 'szt.', pack_size: null },
      meant: best?.option ?? null,
      isNew: !known,
    };
  }

  const answers = new Map<string, ProductSearch>();
  /** One written name is looked for several times: with its amount, without it and again by the next part of the screen. */
  function search(query: string) {
    const known = answers.get(query);
    if (known) return known;
    if (answers.size >= MOST_ANSWERS) answers.clear();
    const answer = searchFor(query);
    answers.set(query, answer);
    return answer;
  }

  return { search };
}

export type ProductSearch = {
  options: ProductOption[];
  foundBy: Map<ProductOption, string>;
  typed: ProductOption | null;
  meant: ProductOption | null;
  isNew: boolean;
};

const toName = (kind: Kind, text: string): Name => {
  const key = nameKey(text);
  return { kind, text: text.trim(), key, words: wordsOf(key) };
};

function catalogueNames(entry: Catalogued, language: string) {
  const [main, foreign] = language === 'pl' ? [entry.pl, entry.en] : [entry.en, entry.pl];
  const hidden = [...entry.synonimy_pl, ...entry.synonimy_en].map((name) => toName('hidden', name));
  return [toName('main', main), toName('foreign', foreign), ...hidden];
}

function toEntry(option: ProductOption, given: string[], others: Name[], picks = 0, boughtAt: string | null = null): Entry {
  const names = [toName('shown', option.name), ...given.map((name) => toName('given', name)), ...others];
  const letters = new Set(names.flatMap(({ words }) => words.map((word) => word[0])));
  return { option, picks, boughtAt, names: uniqueBy(names, ({ key }) => key), catalogued: others, letters };
}

/** Kept for as long as the data they were made of, so that a change of one product does not read all the names again. */
function createEntries(language: string) {
  const names = new WeakMap<Catalogued, Name[]>();
  const own = new WeakMap<ProductDTO, { from: Catalogued | undefined; entry: Entry }>();
  const others = new WeakMap<Catalogued, Entry>();
  const namesOf = (entry: Catalogued) => {
    const made = names.get(entry) ?? catalogueNames(entry, language);
    names.set(entry, made);
    return made;
  };
  return {
    ofProduct: (product: ProductDTO, from: Catalogued | undefined) => {
      const made = own.get(product);
      if (made && made.from === from) return made.entry;
      const { id, name, names, aisle, unit, pack_size, picks_count, last_bought_at } = product;
      const entry = toEntry({ id, name, aisle, unit, pack_size }, names, from ? namesOf(from) : [], picks_count, last_bought_at);
      own.set(product, { from, entry });
      return entry;
    },
    ofCatalogue: (from: Catalogued) => {
      const name = language === 'pl' ? from.pl : from.en;
      const entry = others.get(from) ?? toEntry({ id: null, name, aisle: from.dzial, unit: from.baza ?? 'szt.', pack_size: null }, [], namesOf(from));
      others.set(from, entry);
      return entry;
    },
  };
}

const entriesIn = inLanguage(createEntries);

type Fits = (word: string, token: string) => boolean;
type Query = { key: string; forms: Forms; tokens: string[]; fits: Fits };

const [SAME, IN_FULL, CHOSEN, AT_START, AT_FOREIGN_START, AT_START_OF_NEW, FURTHER, IN_OTHER_NAME, IN_CATALOGUE] = [0, 1, 2, 3, 4, 5, 6, 7, 8];

const isSeen = ({ place }: Found) => place <= FURTHER;
/** Written in full, it is also a name of this product that nobody can see. */
const isHidden = ({ entry, name }: Found, key: string) =>
  !['main', 'foreign'].includes(name.kind) && entry.names.slice(1).some((other) => other.key === key);

/** Where what was written is found. All its words have to be in one name, in any order. */
function placeOf(entry: Entry, { key, forms, tokens, fits }: Query): Found | null {
  const isOwn = entry.option.id !== null;
  const isChosen = isOwn && entry.picks > 0;
  const found: Found[] = [];
  for (const name of entry.names) {
    const { kind, words } = name;
    const isIn = tokens.every((token) => words.some((word) => fits(word, token)));
    const isFull = name.key === key || isForm(name, forms);
    if (!isIn && !isFull) continue;
    const isStart = isFull || fits(words[0], tokens[0]);
    let place = kind === 'given' ? IN_OTHER_NAME : IN_CATALOGUE;
    if (isOwn && kind === 'shown' && name.key === key) place = SAME;
    // Written in full, it is that very product, whatever the household calls it.
    else if (isOwn && isFull) place = IN_FULL;
    // "pepper" is rather the black pepper that is always bought than a pepperoni.
    else if (isChosen && (kind === 'shown' || kind === 'main')) place = CHOSEN;
    else if (kind === 'shown') place = !isStart ? FURTHER : isOwn ? AT_START : AT_START_OF_NEW;
    else if (isFull) place = IN_OTHER_NAME;
    else if (isOwn && kind === 'main') place = isStart ? AT_START : FURTHER;
    else if (isOwn && kind === 'foreign' && isStart) place = AT_FOREIGN_START;
    found.push({ entry, place, name });
  }
  if (!found.length) return null;
  const [best] = sortBy(found, ({ place }) => place);
  // A name that can be seen explains itself, and the main one of the catalogue says more than one of its other names.
  const { name } = found.find(({ name: { kind } }) => kind === 'shown') ?? found.find(({ name: { kind } }) => kind === 'main') ?? best;
  return { ...best, name };
}

/**
 * The most ordinary product among those with a name that fits. For the catalogue egg yolks and eggs can both be "jajka",
 * so it is the one that is also shown under a name from the catalogue, then the one with the shortest name.
 */
function plainest(entries: Entry[], fits: (name: Name) => boolean): Entry | undefined {
  const fitting = entries.flatMap((entry) => {
    const fit = entry.names.filter(fits);
    return fit.length ? { entry, isOwn: entry.option.id !== null, by: Math.min(...fit.map(({ kind }) => CLOSENESS[kind])) } : [];
  });
  const [best] = sortBy(
    fitting,
    // What only the catalogue calls so is as good as another name of what the household has.
    ({ isOwn, by }) => (isOwn ? by : Math.max(by, CLOSENESS.main)),
    ({ entry }) => ordinariness(entry),
    ({ isOwn }) => (isOwn ? 0 : 1),
    ({ entry }) => entry.names[0].words.length,
    [({ entry }) => entry.picks, 'desc'],
    ({ entry }) => entry.names[0].key.length
  );
  return best?.entry;
}

const CLOSENESS: Record<Kind, number> = { shown: 0, given: 1, main: 2, foreign: 2, hidden: 3 };

/** 0 for "Eggs", which the catalogue calls the same, 1 for one of its other names and 2 for "Cute pasta". */
function ordinariness({ names: [shown], catalogued }: Entry) {
  const forms = toForms(shown.text);
  const same = catalogued.filter((name) => name.key === shown.key || isForm(name, forms));
  if (same.some(({ kind }) => kind !== 'hidden')) return 0;
  return same.length ? 1 : 2;
}

const nearest = (found: Found[]) => uniqueBy(sortBy(found, ({ place }) => place), ({ entry }) => entry);

/** What was written without its endings, in Polish and in English, and how its words begin. */
type Forms = { stems: string[]; begins: string[] };
const toStems = (name: string) => [stemPolish, stemEnglish].map((stem) => stemKey(name, stem));
const toForms = (name: string): Forms => ({ stems: toStems(name), begins: wordsOf(nameKey(name)).map((word) => word.slice(0, 2)) });

/** The same name with other endings. Most names are told apart by their first letters, which is much quicker. */
function isForm(name: Name, { begins, stems }: Forms) {
  if (begins.length !== name.words.length || !begins.every((begin) => name.words.some((word) => word.startsWith(begin)))) return false;
  name.stems ??= toStems(name.text);
  return name.stems.some((stem, index) => stem === stems[index]);
}

const startsWith = (word: string, token: string) => word.startsWith(token);

/** With one letter wrong, missing, added or swapped with the next one. The first letter has to be right. */
export function startsAlmostWith(word: string, token: string) {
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
