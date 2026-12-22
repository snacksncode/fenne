export type Timer = {
  /** Its place in the text of the step. */
  start: number;
  text: string;
  seconds: number;
  /** The longer time of a range, such as "1–2 godz." */
  maxSeconds: number | null;
};

export type RecipeStep = {
  /** The heading above it, e.g. "Ciasto". */
  section: string | null;
  text: string;
  timers: Timer[];
};

/** Splits the notes of a recipe, HTML or plain text, into steps for cooking. */
export function recipeSteps(notes: string | null): RecipeStep[] {
  const steps: RecipeStep[] = [];
  let section: string | null = null;
  let isUsed = true;
  const add = (text: string) => steps.push({ section, text, timers: findTimers(text) });
  // A heading with nothing under it is a step like any other.
  const close = () => {
    if (isUsed || !section) return;
    const text = section;
    section = null;
    add(text);
  };

  for (const written of toLines(notes ?? '')) {
    const line = written.replace(HEADING, '').replace(OWN_NUMBER, '').trim();
    if (!line || LINK.test(line)) continue;
    if (HEADING.test(written)) {
      close();
      section = line;
      isUsed = false;
    } else {
      add(line);
      isUsed = true;
    }
  }
  close();
  return steps;
}

/** The first link in the notes. For many recipes it is all that is written there. */
export const linkInNotes = (notes: string | null) => toLines(notes ?? '').join(' ').match(/https?:\/\/\S+/)?.[0] ?? null;

const LINK = /^https?:\/\/\S+$/;

// "1. ", "2) ", "Krok 3: ", "- ", but not "1.5 kg".
const OWN_NUMBER = /^(?:(?:krok|step)\s*\d+\s*[.:)]?|\d{1,2}[.)](?=\s)|[-–—•*·](?=\s))\s*/i;

/** Put before a line that comes from a heading. No text has this character. */
const HEADING = /^\u0001/;
const TAG = /<\/?([a-z][a-z0-9]*)\b[^>]*>/gi;
const INLINE = ['a', 'b', 'strong', 'i', 'em', 'u', 's', 'strike', 'del', 'code', 'span', 'mark', 'sub', 'sup'];

const toLines = (notes: string) =>
  notes
    .replace(TAG, (tag, name: string) => {
      if (INLINE.includes(name.toLowerCase())) return '';
      return /^<h[1-6]\b/i.test(tag) ? '\n\u0001' : '\n';
    })
    .split(/[\r\n]+/)
    .map((line) => decode(line).replace(/\s+/g, ' ').trim());

const ENTITIES: Record<string, string> = {
  amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', deg: '°', ndash: '–', mdash: '—', hellip: '…',
  frac12: '½', frac14: '¼', frac34: '¾', oacute: 'ó', Oacute: 'Ó', times: '×', bull: '•',
};

const decode = (text: string) =>
  text.replace(/&(?:#x([\da-f]+)|#(\d+)|([a-z]+\d*));/gi, (entity, hex?: string, decimal?: string, name?: string) =>
    name ? (ENTITIES[name] ?? entity) : String.fromCodePoint(hex ? parseInt(hex, 16) : Number(decimal))
  );

const FRACTIONS: Record<string, number> = { '½': 0.5, '¼': 0.25, '¾': 0.75, '⅓': 1 / 3, '⅔': 2 / 3 };
const NUMBER = '\\d+\\s*[½¼¾⅓⅔]|\\d+\\s+\\d/\\d|\\d/\\d|\\d+(?:[.,]\\d+)?|[½¼¾⅓⅔]';
const HOUR = '(?:godzin[yęa]?|godz\\.?|hours?|hrs?\\.?|h)';
const MINUTE = '(?:minut[yęa]?|minutes?|mins?)';
const SECOND = '(?:sekund[yęa]?|sek\\.?|seconds?|secs?\\.?)';
// JavaScript's \b does not know Polish letters.
const LETTER = '[a-ząćęłńóśźż]';
const END = `(?!${LETTER})`;

const TIME = new RegExp(
  [
    // "1 godz. 30 min", "1 hour and 15 minutes", "1h30"
    `(\\d+)\\s*${HOUR}\\s*(?:i\\s+|and\\s+)?(\\d+)(?:\\s*${MINUTE}${END}|(?![\\d.,]|\\s*${LETTER}))`,
    // "15 min", "1–2 godz.", "20 do 25 minut"
    `(${NUMBER})(?:\\s*(?:-|–|—|do\\s|to\\s)\\s*(${NUMBER}))?\\s*(?:(${HOUR})|(${MINUTE})|(${SECOND}))${END}`,
    // "pół godziny", "półtorej godziny", "godzinę", "half an hour", "an hour"
    `(?<!${LETTER})(?:(pół\\s+godziny|half\\s+an\\s+hour)|(półtorej\\s+godziny)|(godzinę|an\\s+hour))${END}`,
  ].join('|'),
  'gi'
);

/** Times written in a text, in the order they stand. */
export function findTimers(text: string): Timer[] {
  return [...text.matchAll(TIME)].map((match) => {
    const [found, hours, minutes, from, to, inHours, inMinutes, , half, oneAndHalf, one] = match;
    const timer = { start: match.index, text: found, maxSeconds: null };
    if (hours) return { ...timer, seconds: Number(hours) * 3600 + Number(minutes) * 60 };
    if (half || oneAndHalf || one) return { ...timer, seconds: half ? 1800 : oneAndHalf ? 5400 : 3600 };

    const unit = inHours ? 3600 : inMinutes ? 60 : 1;
    return { ...timer, seconds: toNumber(from) * unit, maxSeconds: to ? toNumber(to) * unit : null };
  });
}

/** Reads "1,5", "½", "1 ½", "1/2" and "1 1/2". */
function toNumber(text: string) {
  const parts = text.replace(/[½¼¾⅓⅔]/, ' $&').trim().split(/\s+/);
  return parts.reduce((sum, part) => {
    const [top, bottom] = part.split('/');
    return sum + (FRACTIONS[part] ?? (bottom ? Number(top) / Number(bottom) : Number(part.replace(',', '.'))));
  }, 0);
}
