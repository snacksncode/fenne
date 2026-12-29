export type Timer = {
  /** Its place in the text. */
  start: number;
  text: string;
  seconds: number;
  /** The longer time of a range, such as "1–2 godz." */
  maxSeconds: number | null;
};

/**
 * A heading names what is under it, e.g. "Ciasto" or "Wskazówki". A tip is said about the paragraph above it. A link
 * alone is not something to read. A picture stands between paragraphs, and its `text` is only its key.
 */
export type TextLine = { text: string; kind: 'text' | 'heading' | 'tip' | 'link' | 'picture'; size?: PictureSize };
export type PictureSize = { width: number; height: number };

/** One piece of how to make a dish, as on a page of a cookbook. */
export type Paragraph = TextLine & {
  /** The same as long as its text is, also when others come and go. */
  key: string;
  /** The heading above it. */
  section: string | null;
  /** Of a text and of a tip. */
  timers: Timer[];
};

/** What is written in the notes of a recipe, HTML or plain text, line by line and exactly as it was written. */
export function textLines(notes: string | null): TextLine[] {
  let hasText = false;
  return toLines(notes ?? '').flatMap((written): TextLine[] => {
    const text = written.replace(MARKS, '').trim();
    if (!text) return [];
    if (written.startsWith(HEADING)) hasText = false;
    else if (written.startsWith(PICTURE)) {
      // A tip is said about words, so under a picture it is a paragraph.
      hasText = false;
      const [key = '', width, height] = text.split(' ');
      return [{ text: key, kind: 'picture', size: { width: Number(width) || 3, height: Number(height) || 2 } }];
    }
    else if (LINK.test(text)) return [{ text, kind: 'link' }];
    else if (hasText && written.startsWith(TIP)) return [{ text, kind: 'tip' }];
    else hasText = true;
    return [{ text, kind: hasText ? 'text' : 'heading' }];
  });
}

/** The same to be read, without the link that is shown apart. */
export function recipeText(notes: string | null, source?: string | null): Paragraph[] {
  const same = new Map<string, number>();
  let section: string | null = null;
  return textLines(notes).flatMap(({ text, kind, size }) => {
    if (kind === 'link' && text === source) return [];
    if (kind === 'heading') section = text;
    const before = same.get(text) ?? 0;
    same.set(text, before + 1);
    return { key: before ? `${text}\n${before}` : text, kind, text, size, section, timers: kind === 'text' || kind === 'tip' ? findTimers(text) : [] };
  });
}

/** The first link in the notes. For many recipes it is all that is written there. */
export const linkInNotes = (notes: string | null) => toLines(notes ?? '').join(' ').match(/https?:\/\/\S+/)?.[0] ?? null;

const LINK = /^https?:\/\/\S+$/;
/** Put before a line that comes from a heading, a quote or a picture. No text has these characters. */
const HEADING = '\u0001';
const TIP = '\u0002';
const PICTURE = '\u0003';
const MARKS = /^[\u0001-\u0003]+/;
/** One of our own, saved with the recipe. */
const IMAGE = /<img\b[^>]*\ssrc="(\w+)"(?:\s+width="(\d+)"\s+height="(\d+)")?[^>]*>/gi;
const TAG = /<\/?([a-z][a-z0-9]*)\b[^>]*>|[\r\n]+/gi;
const INLINE = ['a', 'b', 'strong', 'i', 'em', 'u', 's', 'strike', 'del', 'code', 'span', 'mark', 'sub', 'sup'];

/** An item with a number or a dot that somebody has typed too. */
const OWN_SIGN = /^\s*(?:\d{1,2}[.)]|[-–—•*·])\s/;

function toLines(notes: string) {
  let isTip = false;
  /** Of the last item in a list with numbers. */
  let number: number | null = null;
  const marked = notes.replace(/<(ol|ul|li)\b[^>]*>(?:\s*<p\b[^>]*>)?/gi, (tag, name: string, at: number) => {
    if (!/li/i.test(name)) {
      number = /ol/i.test(name) ? 0 : null;
      return '\n';
    }
    // On the screen the list itself has them.
    const sign = number === null ? '•' : `${++number}.`;
    return `\n${OWN_SIGN.test(notes.slice(at + tag.length)) ? '' : `${sign} `}`;
  });
  return marked
    .replace(IMAGE, `\n${PICTURE}$1 $2 $3\n`)
    .replace(TAG, (tag, name = '') => {
      if (INLINE.includes(name.toLowerCase())) return '';
      if (/^blockquote$/i.test(name)) isTip = !tag.startsWith('</');
      return `\n${/^<h[1-6]\b/i.test(tag) ? HEADING : isTip ? TIP : ''}`;
    })
    .split('\n')
    .map((line) => decode(line).replace(/\s+/g, ' ').trim());
}

const ENTITIES: Record<string, string> = {
  amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', deg: '°', ndash: '–', mdash: '—', hellip: '…',
  frac12: '½', frac14: '¼', frac34: '¾', oacute: 'ó', Oacute: 'Ó', times: '×', bull: '•',
};

const decode = (text: string) =>
  text.replace(/&(?:#x([\da-f]+)|#(\d+)|([a-z]+\d*));/gi, (entity, hex?: string, decimal?: string, name?: string) =>
    name ? (ENTITIES[name] ?? entity) : String.fromCodePoint(hex ? parseInt(hex, 16) : Number(decimal))
  );

const FRACTIONS: Record<string, number> = { '½': 0.5, '¼': 0.25, '¾': 0.75, '⅓': 1 / 3, '⅔': 2 / 3 };
/** As they are written in a story: "przez pięć minut", "po dziesięciu minutach", "for ten minutes". */
const UNITS: Record<string, number> = {
  jedną: 1, jedna: 1, jednej: 1, dwie: 2, dwa: 2, dwóch: 2, trzy: 3, trzech: 3, cztery: 4, czterech: 4, pięć: 5, pięciu: 5, sześć: 6, sześciu: 6,
  siedem: 7, siedmiu: 7, osiem: 8, ośmiu: 8, dziewięć: 9, dziewięciu: 9, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9,
};
const TENS: Record<string, number> = {
  dwadzieścia: 20, dwudziestu: 20, trzydzieści: 30, trzydziestu: 30, czterdzieści: 40, czterdziestu: 40, pięćdziesiąt: 50, pięćdziesięciu: 50,
  sześćdziesiąt: 60, twenty: 20, thirty: 30, forty: 40, fifty: 50, sixty: 60, ninety: 90,
};
const TEENS: Record<string, number> = { dziesięć: 10, dziesięciu: 10, dwanaście: 12, dwunastu: 12, piętnaście: 15, piętnastu: 15, osiemnaście: 18, ten: 10, twelve: 12, fifteen: 15 };
const WORDS = { ...UNITS, ...TENS, ...TEENS };
const anyOf = (words: object) => Object.keys(words).join('|');
const NUMBER = `\\d+\\s*[½¼¾⅓⅔]|\\d+\\s+\\d/\\d|\\d/\\d|\\d+(?:[.,]\\d+)?|[½¼¾⅓⅔]|(?<![a-ząćęłńóśźż])(?:(?:${anyOf(TENS)})(?:[\\s-](?:${anyOf(UNITS)}))?|${anyOf(TEENS)}|${anyOf(UNITS)})(?![a-ząćęłńóśźż])`;
const HOUR = '(?:godzin(?:y|ę|a|ie|om|ach|ami)?|godz\\.?|hours?|hrs?\\.?|h)';
const MINUTE = '(?:minut(?:y|ę|a|ie|om|ach|ami)?|minutes?|mins?)';
const QUARTER = 'kwadrans(?:e|a|ie|ów|om|ach|ami)?';
const SECOND = '(?:sekund(?:y|ę|a|zie|om|ach|ami)?|sek\\.?|seconds?|secs?\\.?)';
// JavaScript's \b does not know Polish letters.
const LETTER = '[a-ząćęłńóśźż]';
const END = `(?!${LETTER})`;

const TIME = new RegExp(
  [
    // "1 godz. 30 min", "1 hour and 15 minutes", "1h30"
    `(\\d+)\\s*${HOUR}\\s*(?:i\\s+|and\\s+)?(\\d+)(?:\\s*${MINUTE}${END}|(?![\\d.,]|\\s*${LETTER}))`,
    // "15 min", "1–2 godz.", "20 do 25 minut"
    `(${NUMBER})(?:\\s*(?:-|–|—|do\\s|to\\s)\\s*(${NUMBER}))?\\s*(?:(${HOUR})|(${MINUTE})|(${SECOND})|(${QUARTER}))${END}`,
    // "pół godziny", "po półtorej godzinie", "godzinę", "po godzinie", "kwadrans", "half an hour", "an hour"
    `(?<!${LETTER})(?:(pół\\s*godzin(?:y|ę|ie)|half\\s+an\\s+hour)|(półtorej\\s+godzin(?:y|ę|ie))|(godzinę|(?<=po\\s)godzinie|an\\s+hour)|(kwadrans(?:ie)?))${END}`,
  ].join('|'),
  'gi'
);

/** Times written in a text, in the order they stand. */
export function findTimers(text: string): Timer[] {
  return [...text.matchAll(TIME)].map((match) => {
    const [found, hours, minutes, from, to, inHours, inMinutes, inSeconds, , half, oneAndHalf, one, quarter] = match;
    const timer = { start: match.index, text: found, maxSeconds: null };
    if (hours) return { ...timer, seconds: Number(hours) * 3600 + Number(minutes) * 60 };
    if (half || oneAndHalf || one || quarter) return { ...timer, seconds: half ? 1800 : oneAndHalf ? 5400 : one ? 3600 : 900 };

    const unit = inHours ? 3600 : inMinutes ? 60 : inSeconds ? 1 : 900;
    return { ...timer, seconds: toNumber(from) * unit, maxSeconds: to ? toNumber(to) * unit : null };
  });
}

/** Reads "1,5", "½", "1 ½", "1/2", "1 1/2" and "dwadzieścia pięć". */
function toNumber(text: string) {
  const parts = text.replace(/[½¼¾⅓⅔]/, ' $&').trim().toLowerCase().split(/[\s-]+/);
  return parts.reduce((sum, part) => {
    const [top, bottom] = part.split('/');
    return sum + (FRACTIONS[part] ?? WORDS[part as keyof typeof WORDS] ?? (bottom ? Number(top) / Number(bottom) : Number(part.replace(',', '.'))));
  }, 0);
}
