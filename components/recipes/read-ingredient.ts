import { nameKey } from '@/utils/name-key';

/** The ways a measure is written, e.g. "łyżki", and its id. */
export type WrittenMeasures = [written: string, id: string][];

type Read = {
  /** What is left to look for. */
  name: string;
  quantity: number | null;
  unit: string | null;
  /** "2 łyżki masła" says the name in another form than the product has. */
  isAmountFirst: boolean;
  /** With the measure, because it can be a part of the name: "2 filety z kurczaka". */
  measuredName: string | null;
};

const NUMBER = String.raw`(\d+/\d+|\d+(?:[.,]\d+)?)`;
const FIRST = new RegExp(String.raw`^${NUMBER}\s*(.+)$`);
/** "A pinch of salt". */
const ONE = /^(?:an?\s+)?(\S+)\s+(.+)$/i;
/** Nobody writes them without a number. */
const NEVER_ALONE = ['g', 'dag', 'kg', 'oz', 'lb', 'ml', 'l', 'fl oz', 'szt.'];
const TO_TASTE = /(?:^|[\s,–-]+)(?:do smaku|to taste|(?:według|wedle|wg) uznania)(?=[\s,:]|$):?/i;
const LAST = new RegExp(String.raw`^(.+?)\s+${NUMBER}\s*(\S*)$`);

function toNumber(text: string) {
  const [top, bottom] = text.replace(',', '.').split('/').map(Number);
  return bottom ? top / bottom : top;
}

const withoutOf = (name: string) => name.replace(/^(?:of|z|ze)\s+/i, '');

/**
 * Splits "masło 200 g", "2 łyżki masła" or "szczypta soli", which is one. Without a measure, `unit` stays empty. The
 * server reads the lines of an imported recipe in the same way, in `Fenne::IngredientParser`.
 */
export function readIngredient(text: string, measures: WrittenMeasures): Read {
  const written = text.replace(TO_TASTE, ' ').trim();
  const isToTaste = !!written && TO_TASTE.test(text);
  const plain = { name: written || text.trim(), quantity: null, unit: isToTaste ? 'do smaku' : null, isAmountFirst: false, measuredName: null };
  const measure = (word: string, fits: (measured: string, key: string) => boolean) => {
    const key = nameKey(word).replace(/\.$/, '');
    return measures.find(([name]) => fits(nameKey(name).replace(/\.$/, ''), key))?.[1] ?? null;
  };
  const exactly = (one: string, key: string) => one === key;

  const last = written.match(LAST);
  if (last) {
    const [, name, number, word] = last;
    // It may be still being written: "masło 2 ły".
    const unit = word ? (measure(word, exactly) ?? measure(word, (one, key) => one.startsWith(key))) : null;
    if (!word || unit) return { ...plain, name, quantity: toNumber(number) || null, unit };
  }
  const first = written.match(FIRST);
  if (first) {
    const [word, ...rest] = first[2].split(/\s+/);
    const unit = rest.length ? measure(word, exactly) : null;
    const name = withoutOf(unit ? rest.join(' ') : first[2]);
    return { name, quantity: toNumber(first[1]) || null, unit, isAmountFirst: true, measuredName: unit && first[2] };
  }
  const one = written.match(ONE);
  const unit = one && measure(one[1], exactly);
  if (unit && !NEVER_ALONE.includes(unit)) {
    return { name: withoutOf(one[2]), quantity: 1, unit, isAmountFirst: true, measuredName: `${one[1]} ${one[2]}` };
  }
  return plain;
}
